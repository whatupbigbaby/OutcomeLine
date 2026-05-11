param(
  [Parameter(ValueFromRemainingArguments = $true)]
  [string[]] $PlaywrightArgs
)

$ErrorActionPreference = 'Stop'

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$visualDir = Join-Path $repoRoot 'test-results/visual'
$visualReportDir = Join-Path $repoRoot 'test-results/visual-report'
$visualServerRootDir = Join-Path $repoRoot 'test-results/visual-server'
$visualServerDir = $visualServerRootDir
$skipWebServer = $env:PLAYWRIGHT_SKIP_WEBSERVER -eq '1'
$reuseWebServer = $env:PLAYWRIGHT_REUSE_SERVER -eq '1'
$visualServerPidPath = $null
$visualServerStatePath = $null
$visualServerLockPath = $null

function Get-PortFromUrl {
  param(
    [string] $Url,
    [int] $FallbackPort
  )

  if (-not $Url) {
    return $FallbackPort
  }

  try {
    $uri = [Uri] $Url
    if ($uri.Port -gt 0) {
      return $uri.Port
    }
  } catch {
    Write-Host "Could not parse URL '$Url'; using fallback port $FallbackPort."
  }

  return $FallbackPort
}

function Ensure-WritableDirectory {
  param([string] $Path)

  New-Item -ItemType Directory -Force -Path $Path | Out-Null
  $probePath = Join-Path $Path ".write-probe-$PID.tmp"
  try {
    Set-Content -LiteralPath $probePath -Value 'ok' -NoNewline -Encoding UTF8
  } finally {
    Remove-Item -LiteralPath $probePath -Force -ErrorAction SilentlyContinue
  }
}

function Add-ProcessId {
  param(
    [System.Collections.Generic.List[int]] $Target,
    [object] $Value
  )

  $resolved = 0
  if ([int]::TryParse([string] $Value, [ref] $resolved) -and $resolved -gt 0 -and $resolved -ne $PID) {
    if (-not $Target.Contains($resolved)) {
      $Target.Add($resolved)
    }
  }
}

function Get-StatePorts {
  $ports = [System.Collections.Generic.List[int]]::new()
  if (Test-Path -LiteralPath $script:visualServerStatePath) {
    try {
      $state = Get-Content -LiteralPath $script:visualServerStatePath -Raw | ConvertFrom-Json
      $ports.Add((Get-PortFromUrl -Url $state.apiUrl -FallbackPort 3000))
      $ports.Add((Get-PortFromUrl -Url $state.webUrl -FallbackPort 4300))
    } catch {
      Write-Host "Could not parse previous visual server state '$([System.IO.Path]::GetFileName($script:visualServerStatePath))'; continuing with port cleanup."
    }
  }

  return $ports.ToArray()
}

function Stop-VisualStateProcesses {
  $processIds = [System.Collections.Generic.List[int]]::new()

  if (Test-Path -LiteralPath $script:visualServerPidPath) {
    Add-ProcessId -Target $processIds -Value (Get-Content -LiteralPath $script:visualServerPidPath -Raw)
  }

  if (Test-Path -LiteralPath $script:visualServerStatePath) {
    try {
      $state = Get-Content -LiteralPath $script:visualServerStatePath -Raw | ConvertFrom-Json
      Add-ProcessId -Target $processIds -Value $state.launcherPid
      foreach ($child in @($state.childPids)) {
        Add-ProcessId -Target $processIds -Value $child.pid
      }
    } catch {
      Write-Host "Could not parse previous visual server state '$([System.IO.Path]::GetFileName($script:visualServerStatePath))'; continuing with port cleanup."
    }
  }

  if (Test-Path -LiteralPath $script:visualServerLockPath) {
    $ownerPath = Join-Path $script:visualServerLockPath 'owner.txt'
    if (Test-Path -LiteralPath $ownerPath) {
      $ownerText = Get-Content -LiteralPath $ownerPath -Raw
      if ($ownerText -match '(?m)^pid=(\d+)$') {
        Add-ProcessId -Target $processIds -Value $Matches[1]
      }
    }
  }

  foreach ($processId in @($processIds | Sort-Object -Unique)) {
    if (Get-Process -Id $processId -ErrorAction SilentlyContinue) {
      Write-Host "Stopping visual server process tree PID $processId..."
      & taskkill.exe /PID $processId /T /F | Out-Host
    }
  }
}

function Clear-VisualLocks {
  Remove-Item -LiteralPath $script:visualServerPidPath -Force -ErrorAction SilentlyContinue
  Remove-Item -LiteralPath $script:visualServerStatePath -Force -ErrorAction SilentlyContinue
  Remove-Item -LiteralPath $script:visualServerLockPath -Recurse -Force -ErrorAction SilentlyContinue
}

function Stop-VisualPorts {
  param([int[]] $AdditionalPorts = @())

  $ports = @(
    Get-PortFromUrl -Url $env:VALUE_TRAK_API_URL -FallbackPort 3000
    Get-PortFromUrl -Url $env:VALUE_TRAK_WEB_URL -FallbackPort 4300
    3000
    4200
    4300
    $AdditionalPorts
  ) | ForEach-Object { $_ } | Where-Object { $_ -gt 0 } | Select-Object -Unique

  & (Join-Path $PSScriptRoot 'stop-dev-ports.ps1') -Ports $ports
}

Ensure-WritableDirectory -Path $visualDir
Ensure-WritableDirectory -Path $visualReportDir
Ensure-WritableDirectory -Path $visualServerDir

if (-not $env:PLAYWRIGHT_VISUAL_RUN_ID) {
  $env:PLAYWRIGHT_VISUAL_RUN_ID = "$(Get-Date -Format 'yyyy-MM-ddTHH-mm-ss-fffZ')-$PID"
}

$visualServerDir = Join-Path $visualServerRootDir $env:PLAYWRIGHT_VISUAL_RUN_ID
$env:VALUE_TRAK_VISUAL_STATE_DIR = $visualServerDir
Ensure-WritableDirectory -Path $visualServerDir

$defaultApiPort = Get-Random -Minimum 20000 -Maximum 40000
$defaultWebPort = $defaultApiPort + 1
if (-not $env:VALUE_TRAK_API_URL) {
  $env:VALUE_TRAK_API_URL = "http://127.0.0.1:$defaultApiPort"
}
if (-not $env:VALUE_TRAK_WEB_URL) {
  $env:VALUE_TRAK_WEB_URL = "http://127.0.0.1:$defaultWebPort"
}

$apiPort = Get-PortFromUrl -Url $env:VALUE_TRAK_API_URL -FallbackPort 3000
$webPort = Get-PortFromUrl -Url $env:VALUE_TRAK_WEB_URL -FallbackPort 4300
$visualServerPidPath = Join-Path $visualServerDir "visual-server-$apiPort-$webPort.pid"
$visualServerStatePath = Join-Path $visualServerDir "visual-server-$apiPort-$webPort.json"
$visualServerLockPath = Join-Path $visualServerDir "visual-server-$apiPort-$webPort.lock"

if ($skipWebServer -or $reuseWebServer) {
  Write-Host 'Skipping visual-test cleanup because an existing server was explicitly requested.'
} else {
  Stop-VisualStateProcesses
  Stop-VisualPorts -AdditionalPorts (Get-StatePorts)
  Clear-VisualLocks

  if ($env:PLAYWRIGHT_SKIP_VISUAL_BUILD -ne '1') {
    Write-Host 'Building production artifacts for visual tests...'
    & npm run build
    if ($LASTEXITCODE -ne 0) {
      exit $LASTEXITCODE
    }
    $env:PLAYWRIGHT_SKIP_VISUAL_BUILD = '1'
  }

  Stop-VisualStateProcesses
  Stop-VisualPorts -AdditionalPorts (Get-StatePorts)
  Clear-VisualLocks
}

$playwright = Join-Path $repoRoot 'node_modules/.bin/playwright.cmd'
if (-not (Test-Path $playwright)) {
  throw "Playwright executable was not found at '$playwright'. Run npm install first."
}

$normalizedPlaywrightArgs = @(
  foreach ($arg in $PlaywrightArgs) {
    if ($arg -eq '--update-snapshots' -or $arg -eq '-u') {
      '--update-snapshots=all'
    } else {
      $arg
    }
  }
)

& $playwright test -c (Join-Path $repoRoot 'tests/visual/playwright.config.ts') @normalizedPlaywrightArgs
$playwrightExitCode = $LASTEXITCODE

if (-not ($skipWebServer -or $reuseWebServer)) {
  Stop-VisualStateProcesses
  Stop-VisualPorts -AdditionalPorts (Get-StatePorts)
  Clear-VisualLocks
}

exit $playwrightExitCode

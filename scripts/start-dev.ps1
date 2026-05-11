param(
  [int[]] $Ports = @(3000, 4200),
  [int] $StartupTimeoutSeconds = 180,
  [switch] $Wait
)

$ErrorActionPreference = 'Stop'

$repoRoot = Resolve-Path (Join-Path $PSScriptRoot '..')
$codexDir = Join-Path $repoRoot '.codex'
New-Item -ItemType Directory -Force -Path $codexDir | Out-Null

$apiOutLog = Join-Path $codexDir 'api.out.log'
$apiErrLog = Join-Path $codexDir 'api.err.log'
$webOutLog = Join-Path $codexDir 'web.out.log'
$webErrLog = Join-Path $codexDir 'web.err.log'
$script:netTcpFallbackNoticeShown = $false

function Write-Step {
  param([string] $Message)
  Write-Host "[start-dev] $Message"
}

function Invoke-NetstatAno {
  $candidates = @()
  if ($env:WINDIR) {
    $candidates += Join-Path $env:WINDIR 'System32\netstat.exe'
  }
  $candidates += @(
    'C:\Windows\System32\netstat.exe',
    'netstat'
  )

  foreach ($candidate in $candidates) {
    $command = Get-Command $candidate -ErrorAction SilentlyContinue
    if ($command) {
      return & $command.Source -ano
    }
  }

  throw 'netstat.exe was not found; cannot discover dev-server listeners.'
}

function Normalize-ProcessPathEnvironment {
  $variables = [Environment]::GetEnvironmentVariables('Process')
  $hasPath = $false
  $hasPATH = $false

  foreach ($key in $variables.Keys) {
    if ($key -ceq 'Path') {
      $hasPath = $true
    }
    if ($key -ceq 'PATH') {
      $hasPATH = $true
    }
  }

  $pathParts = [System.Collections.Generic.List[string]]::new()
  foreach ($scope in @('Process', 'User', 'Machine')) {
    foreach ($name in @('Path', 'PATH')) {
      $value = [Environment]::GetEnvironmentVariable($name, $scope)
      if (-not $value) {
        continue
      }
      foreach ($part in ($value -split ';')) {
        $trimmed = $part.Trim()
        if ($trimmed -and -not $pathParts.Contains($trimmed)) {
          [void] $pathParts.Add($trimmed)
        }
      }
    }
  }
  if (-not $pathParts.Count) {
    [void] $pathParts.Add('N:\nodejs')
  }
  if ((Test-Path 'N:\nodejs') -and -not $pathParts.Contains('N:\nodejs')) {
    [void] $pathParts.Add('N:\nodejs')
  }
  $pathValue = $pathParts -join ';'

  [Environment]::SetEnvironmentVariable('Path', $pathValue, 'Process')
  [Environment]::SetEnvironmentVariable('PATH', $null, 'Process')

  if ($hasPath -and $hasPATH) {
    Write-Step 'Duplicate Path/PATH entries were present and have been normalized.'
    return $true
  }

  Write-Step 'No duplicate Path/PATH process entries detected; Path was still normalized.'
  return $false
}

function Get-ListenersOnPorts {
  param([int[]] $RequestedPorts)

  try {
    return @(
      Get-NetTCPConnection -LocalPort $RequestedPorts -State Listen -ErrorAction Stop |
        Select-Object LocalAddress, LocalPort, State, OwningProcess
    )
  } catch {
    if (-not $script:netTcpFallbackNoticeShown) {
      Write-Step "Get-NetTCPConnection failed: $($_.Exception.Message)"
      Write-Step 'Falling back to netstat -ano for listener discovery.'
      $script:netTcpFallbackNoticeShown = $true
    }
    $portSet = [System.Collections.Generic.HashSet[int]]::new()
    foreach ($port in $RequestedPorts) {
      [void] $portSet.Add($port)
    }

    $listeners = @()
    $lines = Invoke-NetstatAno
    foreach ($line in $lines) {
      if ($line -notmatch '^\s*TCP\s+(.+?)\s+(.+?)\s+LISTENING\s+(\d+)\s*$') {
        continue
      }
      $localAddress = $Matches[1].Trim()
      $processId = [int] $Matches[3]
      if ($localAddress -notmatch ':(\d+)$') {
        continue
      }
      $port = [int] $Matches[1]
      if (-not $portSet.Contains($port)) {
        continue
      }
      $listeners += [pscustomobject]@{
        LocalAddress = $localAddress
        LocalPort = $port
        State = 'Listen'
        OwningProcess = $processId
      }
    }
    return $listeners
  }
}

function Stop-ProcessesOnPorts {
  param([int[]] $RequestedPorts)

  $connections = @(Get-ListenersOnPorts -RequestedPorts $RequestedPorts)
  $processIds = @(
    $connections |
      Select-Object -ExpandProperty OwningProcess -Unique |
      Where-Object { $_ -and $_ -gt 0 }
  )

  if (-not $processIds.Count) {
    Write-Step "No listening processes found on ports $($RequestedPorts -join ', ')."
    return @()
  }

  $stopped = @()
  foreach ($processId in $processIds) {
    $proc = Get-Process -Id $processId -ErrorAction SilentlyContinue
    if ($null -eq $proc) {
      Write-Step "Process $processId already exited; skipping."
      continue
    }

    Write-Step "Stopping process $processId ($($proc.ProcessName)) on requested dev port..."
    Stop-Process -Id $processId -Force -ErrorAction Stop
    $stopped += [pscustomobject]@{
      ProcessId = $processId
      ProcessName = $proc.ProcessName
    }
  }

  return $stopped
}

function Start-LoggedProcess {
  param(
    [string] $FilePath,
    [string[]] $ArgumentList,
    [string] $WorkingDirectory,
    [string] $StandardOutputPath,
    [string] $StandardErrorPath,
    [string] $Label
  )

  Remove-Item -Path $StandardOutputPath, $StandardErrorPath -Force -ErrorAction SilentlyContinue

  Write-Step "Starting $Label..."
  $process = Start-Process `
    -FilePath $FilePath `
    -ArgumentList $ArgumentList `
    -WorkingDirectory $WorkingDirectory `
    -RedirectStandardOutput $StandardOutputPath `
    -RedirectStandardError $StandardErrorPath `
    -WindowStyle Hidden `
    -PassThru

  Write-Step "$Label started as process $($process.Id)."
  return $process
}

function Start-DevServerProcesses {
  param([string] $NodeExecutable)

  $apiProcess = Start-LoggedProcess `
    -FilePath $NodeExecutable `
    -ArgumentList @('.\dist\main.js') `
    -WorkingDirectory (Join-Path $repoRoot 'apps/api') `
    -StandardOutputPath $apiOutLog `
    -StandardErrorPath $apiErrLog `
    -Label 'API server on port 3000'

  $webProcess = Start-LoggedProcess `
    -FilePath $NodeExecutable `
    -ArgumentList @('..\..\node_modules\@angular\cli\bin\ng.js', 'serve', '--host', '0.0.0.0', '--port', '4200') `
    -WorkingDirectory (Join-Path $repoRoot 'apps/web') `
    -StandardOutputPath $webOutLog `
    -StandardErrorPath $webErrLog `
    -Label 'Angular web server on port 4200'

  return [pscustomobject]@{
    Api = $apiProcess
    Web = $webProcess
  }
}

function Wait-ForListeningPorts {
  param(
    [int[]] $RequestedPorts,
    [int] $TimeoutSeconds
  )

  $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
  do {
    $listeners = @(Get-ListenersOnPorts -RequestedPorts $RequestedPorts)
    $listeningPorts = @($listeners | Select-Object -ExpandProperty LocalPort -Unique)
    $missing = @($RequestedPorts | Where-Object { $listeningPorts -notcontains $_ })
    if (-not $missing.Count) {
      return $listeners
    }
    Start-Sleep -Seconds 1
  } while ((Get-Date) -lt $deadline)

  $finalListeners = @(Get-ListenersOnPorts -RequestedPorts $RequestedPorts)
  $finalPorts = @($finalListeners | Select-Object -ExpandProperty LocalPort -Unique)
  $missingFinal = @($RequestedPorts | Where-Object { $finalPorts -notcontains $_ })
  throw "Timed out waiting for dev ports: $($missingFinal -join ', ')."
}

function Wait-ForPath {
  param(
    [string] $Path,
    [string] $Description,
    [int] $TimeoutSeconds
  )

  $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
  do {
    if (Test-Path $Path) {
      return
    }
    Start-Sleep -Milliseconds 250
  } while ((Get-Date) -lt $deadline)

  throw "$Description was not found at '$Path'. Run npm run build first."
}

function Write-ErrorLogTail {
  param([string] $Path, [string] $Label)

  if (-not (Test-Path $Path)) {
    Write-Step "$Label error log was not created."
    return
  }

  $content = @(Get-Content $Path -Tail 80)
  if (-not $content.Count) {
    Write-Step "$Label error log is empty."
    return
  }

  Write-Step "$Label error log tail:"
  $content | ForEach-Object { Write-Host $_ }
}

function Stop-StartedProcesses {
  param([object[]] $Processes)

  foreach ($process in $Processes) {
    if ($null -eq $process) {
      continue
    }

    try {
      if (-not $process.HasExited) {
        Write-Step "Stopping process $($process.Id)..."
        Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue
      }
    } catch {
      Write-Step "Could not stop process $($process.Id): $($_.Exception.Message)"
    }
  }
}

function Resolve-NpmExecutable {
  $npmCommand = Get-Command npm.cmd -ErrorAction SilentlyContinue
  if ($npmCommand -and $npmCommand.Source -and (Test-Path $npmCommand.Source)) {
    return $npmCommand.Source
  }

  $npmCommand = Get-Command npm -ErrorAction SilentlyContinue
  if ($npmCommand -and $npmCommand.Source) {
    return $npmCommand.Source
  }

  $candidates = @(
    'N:\nodejs\npm.cmd',
    (Join-Path $repoRoot 'npm.cmd')
  )
  foreach ($candidate in $candidates) {
    if ($candidate -and (Test-Path $candidate)) {
      return $candidate
    }
  }

  throw "npm was not found. PATH after normalization is '$([Environment]::GetEnvironmentVariable('Path', 'Process'))'."
}

function Invoke-TypeScriptBuild {
  param(
    [string] $NodeExecutable,
    [string] $WorkingDirectory,
    [string[]] $Arguments,
    [string] $Label
  )

  $tsc = Join-Path $repoRoot 'node_modules/typescript/lib/tsc.js'
  if (-not (Test-Path $tsc)) {
    throw "TypeScript compiler was not found at '$tsc'. Run npm install first."
  }

  Write-Step "Building $Label..."
  Push-Location $WorkingDirectory
  try {
    & $NodeExecutable $tsc @Arguments
    if ($LASTEXITCODE -ne 0) {
      throw "$Label build failed with exit code $LASTEXITCODE."
    }
  } finally {
    Pop-Location
  }
}

function Invoke-ApiBuild {
  param([string] $NodeExecutable)

  Invoke-TypeScriptBuild `
    -NodeExecutable $NodeExecutable `
    -WorkingDirectory (Join-Path $repoRoot 'packages/types') `
    -Arguments @('-p', 'tsconfig.json') `
    -Label 'shared types'

  Invoke-TypeScriptBuild `
    -NodeExecutable $NodeExecutable `
    -WorkingDirectory (Join-Path $repoRoot 'apps/api') `
    -Arguments @('-p', 'tsconfig.build.json', '--pretty', 'false', '--incremental', 'false') `
    -Label 'API output'
}

function Wait-ForStartedProcesses {
  param(
    [System.Diagnostics.Process] $ApiProcess,
    [System.Diagnostics.Process] $WebProcess,
    [int[]] $RequestedPorts
  )

  Write-Step 'Foreground monitor active; keeping dev servers alive for the caller.'
  $apiProcess = $ApiProcess
  $webProcess = $WebProcess
  $missingSince = $null
  try {
    while ($true) {
      $listeners = @(Get-ListenersOnPorts -RequestedPorts $RequestedPorts)
      $listeningPorts = @($listeners | Select-Object -ExpandProperty LocalPort -Unique)
      $missing = @($RequestedPorts | Where-Object { $listeningPorts -notcontains $_ })
      if ($missing.Count) {
        if ($null -eq $missingSince) {
          $missingSince = Get-Date
          Write-Step "Dev server ports are temporarily missing: $($missing -join ', '). Waiting for recovery..."
        }

        if (((Get-Date) - $missingSince).TotalSeconds -lt 45) {
          Start-Sleep -Seconds 2
          continue
        }

        $apiProcess.Refresh()
        $webProcess.Refresh()
        Write-ErrorLogTail -Path $apiErrLog -Label 'API'
        Write-ErrorLogTail -Path $webErrLog -Label 'Web'
        Write-Step "API launch process status: Id=$($apiProcess.Id), HasExited=$($apiProcess.HasExited)"
        Write-Step "Web launch process status: Id=$($webProcess.Id), HasExited=$($webProcess.HasExited)"
        Write-Step "Dev server ports remained missing: $($missing -join ', '). Restarting dev servers..."

        try {
          Stop-ProcessesOnPorts -RequestedPorts $RequestedPorts | Out-Null
          Stop-StartedProcesses -Processes @($apiProcess, $webProcess)
          Invoke-ApiBuild -NodeExecutable $node
          $startedProcesses = Start-DevServerProcesses -NodeExecutable $node
          $apiProcess = $startedProcesses.Api
          $webProcess = $startedProcesses.Web
          $listeners = @(Wait-ForListeningPorts -RequestedPorts $RequestedPorts -TimeoutSeconds $StartupTimeoutSeconds)
          Write-Step 'Dev servers restarted and listening:'
          $listeners |
            Select-Object LocalAddress, LocalPort, State, OwningProcess |
            Format-Table -AutoSize
          Write-ErrorLogTail -Path $apiErrLog -Label 'API'
          Write-ErrorLogTail -Path $webErrLog -Label 'Web'
          $missingSince = $null
        } catch {
          Write-Step "Restart attempt failed: $($_.Exception.Message)"
          Start-Sleep -Seconds 10
        }
        continue
      }

      if ($null -ne $missingSince) {
        Write-Step 'Dev server ports recovered.'
        $missingSince = $null
      }
      Start-Sleep -Seconds 2
    }
  } finally {
    Stop-ProcessesOnPorts -RequestedPorts $RequestedPorts | Out-Null
    Stop-StartedProcesses -Processes @($apiProcess, $webProcess)
  }
}

function New-LauncherMutex {
  return [System.Threading.Mutex]::new($false, 'Global\ValueTrakDevServerLauncher')
}

$launcherMutex = New-LauncherMutex
$launcherMutexAcquired = $false
try {
  $launcherMutexAcquired = $launcherMutex.WaitOne(0)
  if (-not $launcherMutexAcquired) {
    Write-Step 'Another dev launcher is active; waiting for it instead of stopping ports out from under it...'
    $launcherMutexAcquired = $launcherMutex.WaitOne()
    Write-Step 'Dev launcher lock acquired.'
  }

$hadDuplicatePath = Normalize-ProcessPathEnvironment
$stoppedProcesses = Stop-ProcessesOnPorts -RequestedPorts $Ports

function Resolve-NodeExecutable {
  $nodeCommand = Get-Command node -ErrorAction SilentlyContinue
  if ($nodeCommand -and $nodeCommand.Source -and (Test-Path $nodeCommand.Source)) {
    return $nodeCommand.Source
  }

  $npmCommand = Get-Command npm.cmd -ErrorAction SilentlyContinue
  $candidates = @()
  if ($npmCommand -and $npmCommand.Source) {
    $candidates += Join-Path (Split-Path $npmCommand.Source -Parent) 'node.exe'
  }
  $candidates += @(
    'N:\nodejs\node.exe',
    (Join-Path $repoRoot 'node.exe')
  )

  foreach ($candidate in $candidates) {
    if ($candidate -and (Test-Path $candidate)) {
      return $candidate
    }
  }

  throw "node.exe was not found. PATH after normalization is '$([Environment]::GetEnvironmentVariable('Path', 'Process'))'."
}

$node = Resolve-NodeExecutable
if (-not (Test-Path $node)) {
  throw "node.exe was not found at '$node'."
}
Write-Step "Using Node executable: $node"

Invoke-ApiBuild -NodeExecutable $node

$apiMain = Join-Path $repoRoot 'apps/api/dist/main.js'
Wait-ForPath -Path $apiMain -Description 'API build output' -TimeoutSeconds $StartupTimeoutSeconds

$ngCli = Join-Path $repoRoot 'node_modules/@angular/cli/bin/ng.js'
if (-not (Test-Path $ngCli)) {
  throw "Angular CLI entrypoint was not found at '$ngCli'. Run npm install first."
}

$startedProcesses = Start-DevServerProcesses -NodeExecutable $node
$apiProcess = $startedProcesses.Api
$webProcess = $startedProcesses.Web

try {
  $listeners = @(Wait-ForListeningPorts -RequestedPorts $Ports -TimeoutSeconds $StartupTimeoutSeconds)
  Write-Step 'Dev servers are listening:'
  $listeners |
    Select-Object LocalAddress, LocalPort, State, OwningProcess |
    Format-Table -AutoSize
  Write-Step "duplicate Path/PATH present before normalization: $hadDuplicatePath"
  if ($stoppedProcesses.Count) {
    Write-Step 'Stopped processes:'
    $stoppedProcesses | Format-Table -AutoSize
  } else {
    Write-Step 'Stopped processes: none.'
  }
  Write-ErrorLogTail -Path $apiErrLog -Label 'API'
  Write-ErrorLogTail -Path $webErrLog -Label 'Web'
  Write-Step 'API:  http://localhost:3000'
  Write-Step 'Web:  http://localhost:4200'
  if ($Wait) {
    Wait-ForStartedProcesses -ApiProcess $apiProcess -WebProcess $webProcess -RequestedPorts $Ports
  }
} catch {
  Write-ErrorLogTail -Path $apiErrLog -Label 'API'
  Write-ErrorLogTail -Path $webErrLog -Label 'Web'
  Write-Step "API process status: Id=$($apiProcess.Id), HasExited=$($apiProcess.HasExited)"
  Write-Step "Web process status: Id=$($webProcess.Id), HasExited=$($webProcess.HasExited)"
  Stop-StartedProcesses -Processes @($apiProcess, $webProcess)
  throw
}
} finally {
  if ($launcherMutexAcquired) {
    $launcherMutex.ReleaseMutex()
  }
  $launcherMutex.Dispose()
}

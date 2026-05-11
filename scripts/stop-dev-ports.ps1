param(
  [string[]] $Ports = @('3000', '4200', '4300'),
  [int] $TimeoutSeconds = 10,
  [Parameter(ValueFromRemainingArguments = $true)]
  [string[]] $RemainingPorts
)

$ErrorActionPreference = 'Stop'

function Convert-ToPortList {
  param(
    [string[]] $RequestedPorts,
    [string[]] $TrailingPorts
  )

  $resolvedPorts = [System.Collections.Generic.List[int]]::new()
  foreach ($token in @($RequestedPorts + $TrailingPorts)) {
    if ([string]::IsNullOrWhiteSpace($token)) {
      continue
    }

    foreach ($part in ($token -split ',')) {
      $trimmed = $part.Trim()
      if (-not $trimmed) {
        continue
      }

      $port = 0
      if (-not [int]::TryParse($trimmed, [ref] $port)) {
        throw "Invalid port '$trimmed'. Pass ports as separate values or a comma-separated list."
      }
      if ($port -le 0 -or $port -gt 65535) {
        throw "Invalid port '$port'. Ports must be between 1 and 65535."
      }

      if (-not $resolvedPorts.Contains($port)) {
        $resolvedPorts.Add($port)
      }
    }
  }

  return , [int[]] $resolvedPorts.ToArray()
}

function New-PortSet {
  param([int[]] $RequestedPorts)

  return @(
    $RequestedPorts |
      Where-Object { $_ -gt 0 } |
      Sort-Object -Unique
  )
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
      $output = @()
      $output += & $command.Source -ano
      $output += & $command.Source -ano -p TCP
      $output += & $command.Source -ano -p TCPv6
      return $output
    }
  }

  throw 'netstat.exe was not found; cannot discover dev-server listeners.'
}

function Select-UniqueListeners {
  param([object[]] $Listeners)

  return @(
    $Listeners |
      Where-Object { $null -ne $_ -and $_.LocalPort } |
      Sort-Object LocalPort, OwningProcess, LocalAddress -Unique
  )
}

function Get-DevPortListenersFromNetTcp {
  param([int[]] $RequestedPorts)

  $command = Get-Command Get-NetTCPConnection -ErrorAction SilentlyContinue
  if (-not $command) {
    return $null
  }

  $portSet = New-PortSet -RequestedPorts $RequestedPorts
  $listeners = @()

  try {
    $connections = Get-NetTCPConnection -State Listen -ErrorAction Stop
  } catch {
    return $null
  }

  foreach ($connection in $connections) {
    $localPort = [int] $connection.LocalPort
    if ($portSet -notcontains $localPort) {
      continue
    }

    $listeners += [pscustomobject]@{
      LocalAddress = $connection.LocalAddress
      LocalPort = $localPort
      OwningProcess = [int] $connection.OwningProcess
    }
  }

  return Select-UniqueListeners -Listeners $listeners
}

function Get-DevPortListenersFromNetstat {
  param([int[]] $RequestedPorts)

  $portSet = New-PortSet -RequestedPorts $RequestedPorts
  $netstatOutput = Invoke-NetstatAno
  if ($LASTEXITCODE -ne 0) {
    throw "netstat -ano failed with exit code $LASTEXITCODE."
  }

  $listeners = @()
  foreach ($line in $netstatOutput) {
    if ($line -notmatch '^\s*TCP\s+(\S+)\s+\S+\s+LISTENING\s+(\d+)\s*$') {
      continue
    }

    $localAddress = $Matches[1].Trim()
    $owningProcess = [int] $Matches[2]
    $portMatch = [regex]::Match($localAddress, ':(\d+)$')
    if (-not $portMatch.Success) {
      continue
    }

    $localPort = [int] $portMatch.Groups[1].Value
    if ($portSet -notcontains $localPort) {
      continue
    }

    $listeners += [pscustomobject]@{
      LocalAddress = $localAddress
      LocalPort = $localPort
      OwningProcess = $owningProcess
    }
  }

  return Select-UniqueListeners -Listeners $listeners
}

function Get-DevPortListeners {
  param([int[]] $RequestedPorts)

  $listeners = @(
    Get-DevPortListenersFromNetstat -RequestedPorts $RequestedPorts |
      Where-Object { $null -ne $_ }
  )
  if ($listeners.Count) {
    return $listeners
  }

  return Get-DevPortListenersFromNetTcp -RequestedPorts $RequestedPorts
}

function Format-ListenerSummary {
  param([object[]] $Listeners)

  return (
    Select-UniqueListeners -Listeners $Listeners |
      ForEach-Object { "port $($_.LocalPort) PID $($_.OwningProcess)" }
  ) -join '; '
}

function Stop-DevPortListeners {
  param(
    [int[]] $RequestedPorts = @(3000, 4200, 4300),
    [int] $WaitSeconds = 10
  )

  $listeners = @(
    Get-DevPortListeners -RequestedPorts $RequestedPorts |
      Where-Object { $null -ne $_ -and $_.LocalPort }
  )
  if (-not $listeners.Count) {
    Write-Host "No existing dev server listeners found on ports $($RequestedPorts -join ', ')."
    return
  }

  $listenersByProcess = $listeners | Group-Object OwningProcess
  foreach ($group in $listenersByProcess) {
    $processId = [int] $group.Name
    $process = Get-Process -Id $processId -ErrorAction SilentlyContinue

    if ($null -eq $process) {
      Write-Host "Process $processId already exited; skipping."
      continue
    }

    $ports = @($group.Group | Select-Object -ExpandProperty LocalPort -Unique)
    Write-Host "Stopping dev listener PID $processId ($($process.ProcessName)) on port(s) $($ports -join ', ')..."
    try {
      Stop-Process -Id $processId -Force -ErrorAction Stop
    } catch {
      $stillRunning = Get-Process -Id $processId -ErrorAction SilentlyContinue
      if ($null -ne $stillRunning) {
        throw
      }
      Write-Host "Process $processId exited before cleanup completed; continuing."
    }
  }

  $deadline = (Get-Date).AddSeconds($WaitSeconds)
  do {
    Start-Sleep -Milliseconds 250
    $remaining = @(
      Get-DevPortListeners -RequestedPorts $RequestedPorts |
        Where-Object { $null -ne $_ -and $_.LocalPort }
    )
    if (-not $remaining.Count) {
      Write-Host "Dev ports $($RequestedPorts -join ', ') are clear."
      return
    }
  } while ((Get-Date) -lt $deadline)

  if ($remaining.Count) {
    $summary = Format-ListenerSummary -Listeners $remaining
    throw "Dev port cleanup failed after ${WaitSeconds}s; listeners remain: $summary"
  }
}

$resolvedPorts = Convert-ToPortList -RequestedPorts $Ports -TrailingPorts $RemainingPorts
Stop-DevPortListeners -RequestedPorts $resolvedPorts -WaitSeconds $TimeoutSeconds

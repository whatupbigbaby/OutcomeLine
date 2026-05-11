param(
  [Parameter(ValueFromRemainingArguments = $true)]
  [string[]] $PlaywrightArgs
)

$ErrorActionPreference = 'Stop'

Write-Host 'Delegating to scripts/run-visual-tests.ps1 for scoped visual startup, artifact probes, and cleanup.'
& (Join-Path $PSScriptRoot 'run-visual-tests.ps1') @PlaywrightArgs
exit $LASTEXITCODE

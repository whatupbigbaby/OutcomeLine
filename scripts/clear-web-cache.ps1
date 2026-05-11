param()

$ErrorActionPreference = 'Stop'

$repoRoot = Resolve-Path (Join-Path $PSScriptRoot '..')
$cachePath = Join-Path $repoRoot 'apps/web/.angular/cache'
$resolvedWebRoot = Resolve-Path (Join-Path $repoRoot 'apps/web')

if (-not (Test-Path $cachePath)) {
  Write-Host "Angular web cache not present; skipping."
  return
}

$resolvedCache = Resolve-Path $cachePath
if (-not $resolvedCache.Path.StartsWith($resolvedWebRoot.Path, [System.StringComparison]::OrdinalIgnoreCase)) {
  throw "Refusing to remove cache outside apps/web: $($resolvedCache.Path)"
}

Write-Host "Removing Angular web cache at $($resolvedCache.Path)..."
Remove-Item -LiteralPath $resolvedCache.Path -Recurse -Force -ErrorAction Stop
Write-Host 'Angular web cache cleared.'

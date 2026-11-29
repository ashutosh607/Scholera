$ErrorActionPreference = 'Stop'
$qualityRoot = Split-Path $PSScriptRoot -Parent
$frontendRoot = Join-Path $qualityRoot 'baseline/frontend'
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'quality.test.jsx') -Destination (Join-Path $frontendRoot 'src/test/quality-audit.test.jsx')
Push-Location $frontendRoot
try {
  $ErrorActionPreference = 'Continue' # Windows PowerShell wraps native stderr as ErrorRecord; retain the complete failing test output.
  & node node_modules/vitest/vitest.mjs run src/test/quality-audit.test.jsx 2>&1 | Tee-Object (Join-Path $PSScriptRoot 'quality-results.txt')
  $testExit = $LASTEXITCODE
} finally { Pop-Location }
exit $testExit

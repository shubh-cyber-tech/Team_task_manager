$nodeDir = "C:\Program Files\nodejs"
if (-not (Test-Path "$nodeDir\npm.cmd")) {
  Write-Host "Node.js not found. Install from https://nodejs.org then restart PowerShell." -ForegroundColor Red
  exit 1
}
$env:Path = "$nodeDir;" + $env:Path
Set-Location "$PSScriptRoot\frontend"
& npm run dev

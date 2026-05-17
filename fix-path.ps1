# Run once per PowerShell session if npm is not recognized
$nodeDir = "C:\Program Files\nodejs"
if (Test-Path "$nodeDir\npm.cmd") {
  $env:Path = "$nodeDir;" + $env:Path
  Write-Host "npm ready:" -NoNewline
  & npm --version
} else {
  Write-Host "Install Node.js from https://nodejs.org" -ForegroundColor Red
}

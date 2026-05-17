# Test database connection (run from project folder)
$nodeDir = "C:\Program Files\nodejs"
$env:Path = "$nodeDir;" + $env:Path
Set-Location $PSScriptRoot

Write-Host "Checking Docker Postgres..." -ForegroundColor Cyan
docker compose ps

Write-Host "`nTesting Prisma connection..." -ForegroundColor Cyan
Set-Location backend
npx prisma db push
if ($LASTEXITCODE -eq 0) {
  Write-Host "`nDatabase OK. Start API with: .\start-api.ps1" -ForegroundColor Green
} else {
  Write-Host "`nFailed. Is Docker Desktop running? Run: docker compose up -d" -ForegroundColor Red
}

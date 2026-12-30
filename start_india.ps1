Write-Host "Starting KrishiBharat India (Python ML Backend + HTML/CSS/JS Website at http://127.0.0.1:8010)..." -ForegroundColor Green
Set-Location -LiteralPath (Join-Path $PSScriptRoot "backend")
& .\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8010

@echo off
cd /d "%~dp0"
curl.exe -fsS http://127.0.0.1:5187/api -o nul 2>nul
if errorlevel 1 (
  start "Balegh" /min python server.py
  timeout /t 2 /nobreak >nul
  curl.exe -fsS http://127.0.0.1:5187/api -o nul 2>nul
  if errorlevel 1 (
    echo Shared server unavailable. Close any older Balegh server on port 5187 and try again.
    pause
    exit /b 1
  )
)
start "" http://127.0.0.1:5187/

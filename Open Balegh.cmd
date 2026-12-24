@echo off
cd /d "%~dp0"
curl.exe -fsS http://127.0.0.1:5187/ -o nul 2>nul
if errorlevel 1 (
  start "Balegh" /min python server.py
  timeout /t 2 /nobreak >nul
)
start "" http://127.0.0.1:5187/

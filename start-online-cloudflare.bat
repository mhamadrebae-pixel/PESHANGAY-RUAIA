@echo off
title Ruya Mobile POS - Online Cloudflare Tunnel
color 0b

echo ========================================================
echo       Ruya Mobile POS - Online Access (Cloudflare)
echo ========================================================
echo.

cd /d "%~dp0"

echo [1/3] Checking local server on port 5000...
netstat -ano | findstr ":5000" | findstr "LISTENING" >nul 2>&1
if %errorlevel% neq 0 (
    echo [2/3] Starting Ruya POS server in background...
    cd /d "%~dp0server"
    start "Ruya_Server_5000" /min cmd /c "node dist/index.js"
    cd /d "%~dp0"
    ping -n 4 127.0.0.1 >nul 2>&1
) else (
    echo     Server is already running on port 5000.
)

echo [3/3] Opening Cloudflare HTTPS Tunnel...
echo.
echo ========================================================
echo  Wait a few seconds for your https://....trycloudflare.com link.
echo  Open that link on your mobile phone from anywhere!
echo  Keep this window open while using online access.
echo ========================================================
echo.

if exist "%~dp0tools\cloudflared.exe" (
    "%~dp0tools\cloudflared.exe" tunnel --protocol http2 --url http://localhost:5000
) else (
    echo [ERROR] tools\cloudflared.exe was not found!
)

pause

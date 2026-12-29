@echo off
title Ruya Mobile POS System

echo =======================================================
echo           Ruya Mobile Shop POS System
echo =======================================================
echo.

cd /d "%~dp0"

echo [1/3] Checking server on port 5000...
netstat -ano | findstr ":5000" | findstr "LISTENING" >nul 2>&1
if %errorlevel% equ 0 (
    echo     Server is already running on port 5000.
) else (
    echo [2/3] Starting server...
    cd /d "%~dp0server"
    start "Ruya_Server_5000" /min cmd /c "node dist/index.js"
    cd /d "%~dp0"
    ping -n 3 127.0.0.1 >nul 2>&1
)

echo [3/3] Opening browser at http://localhost:5000 ...
start http://localhost:5000

echo.
echo =======================================================
echo  Success! Ruya POS opened in your browser.
echo  Username: admin
echo  Password: admin123
echo =======================================================
ping -n 3 127.0.0.1 >nul 2>&1
exit

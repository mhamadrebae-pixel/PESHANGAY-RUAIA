@echo off
title Stop Ruya POS System

echo =======================================================
echo          Stopping Ruya POS System Server
echo =======================================================
echo.

echo Stopping processes listening on port 5000...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":5000" ^| findstr "LISTENING"') do (
    taskkill /f /pid %%a >nul 2>&1
)

echo Stopping Cloudflare Tunnel if running...
taskkill /f /im cloudflared.exe >nul 2>&1

echo.
echo =======================================================
echo  Server and Cloudflare Tunnel stopped successfully.
echo =======================================================
ping -n 3 127.0.0.1 >nul 2>&1
exit

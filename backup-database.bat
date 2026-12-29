@echo off
title Ruya POS Database Backup

echo ========================================================
echo      Ruya Mobile POS Database Safe Backup (WAL-Safe)
echo ========================================================
echo.

cd /d "%~dp0"

if not exist "backups" (
    mkdir backups
)

for /f "tokens=1-3 delims=/- " %%a in ('date /t') do set D1=%%c-%%a-%%b
set T1=%time:~0,2%-%time:~3,2%
set T1=%T1: =0%

cd /d "%~dp0server"
node -e "import Database from 'better-sqlite3'; import path from 'path'; const db = new Database('./ruya_mobile.db'); const stamp = new Date().toISOString().replace(/[:.]/g,'-').slice(0,19); const dest = path.resolve('../backups', 'ruya-db-backup-' + stamp + '.db'); db.backup(dest).then(() => { console.log('[SUCCESS] Safe backup saved to: ' + dest); db.close(); }).catch(e => { console.error('[ERROR]', e); process.exit(1); });"

echo.
echo ========================================================
ping -n 4 127.0.0.1 >nul 2>&1
exit

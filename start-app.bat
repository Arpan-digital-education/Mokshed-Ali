@echo off
cd /d "%~dp0"
echo =======================================================
echo   Starting Arpan Digital Education on http://localhost:3000
echo   Default Admin Login: admin / admin123
echo =======================================================
start "" /min cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:3000"

where node >nul 2>&1
if %ERRORLEVEL% EQU 0 (
  node server.js
) else if exist "%APPDATA%\Antigravity\bin\agy-node.cmd" (
  call "%APPDATA%\Antigravity\bin\agy-node.cmd" server.js
) else (
  echo Node.js not found! Install it using: winget install OpenJS.NodeJS.LTS
)
pause

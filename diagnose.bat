@echo off
title Amsam Agency ERP - System Diagnostics
echo ====================================================
echo Starting Amsam ERP Diagnostics...
echo ====================================================
echo.

:: Check if Node is installed
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ ERROR: Node.js is not installed on this system or not in PATH!
    echo Please install Node.js (v20 or v22 LTS) and try again.
    echo.
    pause
    exit /b
)

:: Run the diagnostics script
node verify-system.js

echo.
echo Press any key to close this diagnostics tool...
pause >nul

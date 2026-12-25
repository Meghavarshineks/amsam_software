@echo off
title Amsam ERP - Bulk Duplicate Purchase Cleaner
echo ======================================================================
echo 🧹 AMSAM ERP - 2-MONTH BULK PURCHASE DUPLICATE CLEANER
echo ======================================================================
echo.
echo [1] Run SAFE PREVIEW (Dry-Run / 0 changes)
echo [2] Run FULL CLEANUP and FIX (Clean all duplicate entries + fix balances)
echo.
set /p choice="Enter option (1 or 2): "

if "%choice%"=="1" (
    echo.
    echo Running Preview Check...
    cd backend
    node clean-duplicate-purchases.js
) else if "%choice%"=="2" (
    echo.
    echo Applying cleanup to database...
    cd backend
    node clean-duplicate-purchases.js --fix
) else (
    echo Invalid choice. Exiting.
)

echo.
echo Press any key to exit...
pause >nul

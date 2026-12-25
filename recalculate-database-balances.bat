@echo off
title Amsam ERP - Complete Balance Recalculation
echo ======================================================================
echo ?? AMSAM ERP - COMPLETE BALANCE SYNCHRONIZATION & RECALCULATION
echo ======================================================================
echo.
echo This script will recalculate all Customer and Supplier ledger balances:
echo   - Customer balances: Opening Balance + Sales (incl Freight & Unloading) - Receipts
echo   - Supplier balances: Opening Balance + Purchases - Payments - Discounts
echo.
echo Press any key to start recalculation...
pause >nul

echo.
echo Running balance recalculation...
cd backend
node recalculate-balances.js

echo.
echo ======================================================================
echo Done! Press any key to exit...
pause >nul

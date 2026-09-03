@echo off
setlocal
chcp 65001 >nul 2>&1
title XJadeo Video Sync for Bitwig - Installer

echo ================================================================
echo   XJadeo Video Sync for Bitwig Studio 6.x - Installer
echo ================================================================
echo.

powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0install.ps1"
if errorlevel 1 (
    echo.
    echo [ERROR] Installation failed.
    echo Press any key to exit.
    pause >nul
    exit /b 1
)

echo.
echo Press any key to close this window...
pause >nul

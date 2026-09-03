@echo off
setlocal

set "XJADEO_EXE="

if exist "%ProgramFiles%\Apps\xjadeo\xjadeo.exe" set "XJADEO_EXE=%ProgramFiles%\Apps\xjadeo\xjadeo.exe"
if exist "%ProgramFiles%\xjadeo\xjadeo.exe" set "XJADEO_EXE=%ProgramFiles%\xjadeo\xjadeo.exe"
if not defined XJADEO_EXE if exist "%ProgramFiles%\XJadeo\xjadeo.exe" set "XJADEO_EXE=%ProgramFiles%\XJadeo\xjadeo.exe"
if not defined XJADEO_EXE if exist "%~dp0xjadeo.exe" set "XJADEO_EXE=%~dp0xjadeo.exe"

if not defined XJADEO_EXE (
   for /f "delims=" %%I in ('where xjadeo.exe 2^>nul') do if not defined XJADEO_EXE set "XJADEO_EXE=%%I"
)

if not defined XJADEO_EXE (
   echo XJadeo was not found.
   echo Install XJadeo 0.8.15 or newer from:
   echo https://xjadeo.sourceforge.net/download.html
   echo.
   pause
   exit /b 1
)

echo Starting XJadeo OSC server on UDP port 12345...
echo Keep this window open while using Bitwig Studio.
echo.
"%XJADEO_EXE%" -O 12345

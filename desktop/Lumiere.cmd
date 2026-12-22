@echo off
rem Opens Lumiere in the installed Stremio app. See launch.js.
title Lumiere
set "RUNTIME=%LOCALAPPDATA%\Programs\Stremio\stremio-runtime.exe"
if not exist "%RUNTIME%" (
    echo.
    echo Lumiere needs the Stremio app for Windows. Install it from https://www.stremio.com/downloads and try again.
    echo.
    pause
    exit /b 1
)
"%RUNTIME%" "%~dp0launch.js"
if errorlevel 1 pause

@echo off
setlocal
cd /d "%~dp0.." || exit /b 1
call bun android
if errorlevel 1 (
    pause
    exit /b 1
)
explorer.exe /select,"%CD%\dist-android\QiushuiTreehole.apk"

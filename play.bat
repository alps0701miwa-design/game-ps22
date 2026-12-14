@echo off
cd /d "%~dp0"
title PRIPYAT 1986 - Local Game Server (127.0.0.1:8765)

set "PY_CMD="
where python >nul 2>&1
if not errorlevel 1 set "PY_CMD=python"
if not defined PY_CMD if exist "%LOCALAPPDATA%\Programs\Python\Python312\python.exe" set "PY_CMD=%LOCALAPPDATA%\Programs\Python\Python312\python.exe"
if not defined PY_CMD if exist "%LOCALAPPDATA%\Programs\Python\Python311\python.exe" set "PY_CMD=%LOCALAPPDATA%\Programs\Python\Python311\python.exe"
if not defined PY_CMD (
    where py >nul 2>&1
    if not errorlevel 1 set "PY_CMD=py"
)

if not defined PY_CMD (
    echo [ERROR] Python not found. Please install Python 3.
    pause
    exit /b 1
)

echo ============================================================
echo   PRIPYAT 1986 - PS2 Playable Demo Server
echo   PC URL:    http://127.0.0.1:8765/
echo   Phone URL: http://^<Your-PC-WiFi-IP^>:8765/
echo   Keep this window open while playing!
echo ============================================================
echo.

start "" /b cmd /c "timeout /t 2 /nobreak >nul && start "" "http://127.0.0.1:8765/""

"%PY_CMD%" -m http.server 8765 --bind 0.0.0.0
if errorlevel 1 (
    echo.
    echo [INFO] Port 8765 may already be running. Try opening:
    echo        http://127.0.0.1:8765/
    pause
)

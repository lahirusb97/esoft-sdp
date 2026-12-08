@echo off
title ESOFT SDP Launcher
cd /d "%~dp0"

echo ==========================================
echo       Starting ESOFT SDP Application
echo ==========================================
echo.

:: Ensure backend .env is populated
if not exist "backend\.env" (
    echo [Backend] Creating .env from .env.example...
    copy "backend\.env.example" "backend\.env" >nul
) else (
    for %%A in ("backend\.env") do if %%~zA==0 (
        echo [Backend] Populating empty .env from .env.example...
        copy /Y "backend\.env.example" "backend\.env" >nul
    )
)

:: Ensure frontend .env is populated
if not exist "frontend\.env" (
    echo [Frontend] Creating .env from .env.example...
    copy "frontend\.env.example" "frontend\.env" >nul
) else (
    for %%A in ("frontend\.env") do if %%~zA==0 (
        echo [Frontend] Populating empty .env from .env.example...
        copy /Y "frontend\.env.example" "frontend\.env" >nul
    )
)

:: Check and install backend dependencies
if not exist "backend\node_modules" (
    echo [Backend] Installing dependencies...
    pushd backend
    call npm install
    popd
    echo.
)

:: Check and install frontend dependencies
if not exist "frontend\node_modules" (
    echo [Frontend] Installing dependencies...
    pushd frontend
    call npm install
    popd
    echo.
)

:: Start Backend and Frontend in separate windows
echo Starting Backend server on http://localhost:3001...
start "ESOFT SDP - Backend" cmd /k "cd /d "%~dp0backend" && npm run start:dev"

echo Starting Frontend server on http://localhost:3000...
start "ESOFT SDP - Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev"

echo.
echo Both servers have been launched in separate terminal windows!
pause

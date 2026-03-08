@echo off
echo ========================================
echo  Comment Manager - Starting...
echo ========================================
echo.

REM Check Node.js
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed.
    echo Please install Node.js 18+ from https://nodejs.org/
    pause
    exit /b 1
)

REM Check if node_modules exists
if not exist "node_modules" (
    echo [INFO] Installing dependencies...
    call npm install
    if %errorlevel% neq 0 (
        echo [ERROR] Failed to install dependencies.
        pause
        exit /b 1
    )
)

if not exist "server\node_modules" (
    echo [INFO] Installing server dependencies...
    cd server
    call npm install
    cd ..
)

REM Check if server is built
if not exist "server\dist\index.js" (
    echo [INFO] Building server...
    cd server
    call npm run build
    cd ..
)

echo.
echo [INFO] Starting server...
echo [INFO] Open http://localhost:3000 in your browser
echo.
node server/dist/index.js
pause
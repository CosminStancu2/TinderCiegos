@echo off
setlocal enabledelayedexpansion

title TinderCiegos - Iniciando Aplicación

echo ========================================
echo    🎯 TinderCiegos - Starting App
echo ========================================
echo.

REM Check if Node.js is installed
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Error: Node.js no está instalado
    echo    Por favor instala Node.js desde https://nodejs.org
    pause
    exit /b 1
)

REM Check Node.js version
for /f "tokens=*" %%i in ('node -v') do set NODE_VERSION=%%i
echo 📦 Node.js version: %NODE_VERSION%

REM Kill existing processes on ports 3000 and 4200
echo 🧹 Limpiando puertos existentes...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3000') do (
    echo    Matando proceso en puerto 3000 (PID: %%a)
    taskkill /f /pid %%a 2>nul
)
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :4200') do (
    echo    Matando proceso en puerto 4200 (PID: %%a)
    taskkill /f /pid %%a 2>nul
)
timeout /t 2 /nobreak >nul

echo.
echo 🔧 Iniciando backend (puerto 3000)...
cd /d "%~dp0backend"
start "TinderCiegos Backend" cmd /k "npm run dev"

echo ⏳ Esperando backend...
timeout /t 5 /nobreak >nul

echo.
echo 🎨 Iniciando frontend (puerto 4200)...
cd /d "%~dp0frontend"
start "TinderCiegos Frontend" cmd /k "npm start"

echo.
echo ⏳ Esperando frontend...
timeout /t 8 /nobreak >nul

echo.
echo ========================================
echo    ✅ TinderCiegos iniciado correctamente!
echo ========================================
echo 📍 Backend API:    http://localhost:3000
echo 🌐 Frontend App:  http://localhost:4200
echo 📚 API Docs:      http://localhost:3000/api-docs
echo.
echo Presiona cualquier tecla para salir...
pause >nul

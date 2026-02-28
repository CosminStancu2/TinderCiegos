@echo off
REM Script para ejecutar todos los scripts de base de datos en orden correcto
REM TinderCiegos - Database Setup Script para Windows

echo 🚀 Iniciando configuración de la base de datos para TinderCiegos...
echo 📅 Fecha: %date%
echo 👤 Usuario: %username%
echo 🖥️  Sistema: Windows
echo.

REM Configuración de la base de datos
if "%DB_HOST%"=="" set DB_HOST=localhost
if "%DB_USER%"=="" set DB_USER=root
if "%DB_PASSWORD%"=="" set DB_PASSWORD=
if "%DB_NAME%"=="" set DB_NAME=tinderciegos

echo 📊 Configuración de la base de datos:
echo    Host: %DB_HOST%
echo    Usuario: %DB_USER%
echo    Base de datos: %DB_NAME%
echo.

REM Función para verificar conexión
echo 🔍 Verificando conexión a la base de datos...
mysql -h %DB_HOST% -u %DB_USER% -p%DB_PASSWORD% -e "SELECT 1" >nul 2>&1
if %errorlevel% neq 0 (
    echo    ❌ Error de conexión
    echo    💡 Verifica tus credenciales de MySQL
    echo.
    pause
    exit /b 1
)
echo    ✅ Conexión exitosa
echo.

REM Función para verificar si la base de datos existe
echo 🔍 Verificando si la base de datos '%DB_NAME%' existe...
mysql -h %DB_HOST% -u %DB_USER% -p%DB_PASSWORD% -e "USE %DB_NAME%" >nul 2>&1
if %errorlevel% neq 0 (
    echo    ❌ Base de datos '%DB_NAME%' no encontrada
    echo    💡 Por favor, crea la base de datos primero:
    echo       CREATE DATABASE %DB_NAME% CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
    echo.
    pause
    exit /b 1
)
echo    ✅ Base de datos '%DB_NAME%' encontrada
echo.

REM Directorio de scripts
set SCRIPT_DIR=%~dp0
set DB_SCRIPTS_DIR=%SCRIPT_DIR%..\

echo 📁 Directorio de scripts: %DB_SCRIPTS_DIR%
echo.

REM Ejecutar scripts en orden
echo 🔄 Ejecutando scripts en orden...
echo.

REM Schema principal
echo 📝 Ejecutando: Schema principal
echo    Archivo: %DB_SCRIPTS_DIR%schema.sql
mysql -h %DB_HOST% -u %DB_USER% -p%DB_PASSWORD% %DB_NAME% < "%DB_SCRIPTS_DIR%schema.sql"
if %errorlevel% neq 0 (
    echo    ❌ Schema principal - Error al ejecutar
    echo.
    pause
    exit /b 1
)
echo    ✅ Schema principal - Completado exitosamente
echo.

REM Schema de accesibilidad
echo 📝 Ejecutando: Schema de accesibilidad
echo    Archivo: %DB_SCRIPTS_DIR%accessibility_schema.sql
mysql -h %DB_HOST% -u %DB_USER% -p%DB_PASSWORD% %DB_NAME% < "%DB_SCRIPTS_DIR%accessibility_schema.sql"
if %errorlevel% neq 0 (
    echo    ❌ Schema de accesibilidad - Error al ejecutar
    echo.
    pause
    exit /b 1
)
echo    ✅ Schema de accesibilidad - Completado exitosamente
echo.

REM Tablas adicionales
echo 📝 Ejecutando: Tablas adicionales
echo    Archivo: %SCRIPT_DIR%create_missing_tables.sql
mysql -h %DB_HOST% -u %DB_USER% -p%DB_PASSWORD% %DB_NAME% < "%SCRIPT_DIR%create_missing_tables.sql"
if %errorlevel% neq 0 (
    echo    ❌ Tablas adicionales - Error al ejecutar
    echo.
    pause
    exit /b 1
)
echo    ✅ Tablas adicionales - Completado exitosamente
echo.

REM Datos de accesibilidad
echo 📝 Ejecutando: Datos de accesibilidad
echo    Archivo: %SCRIPT_DIR%populate_accessibility_data.sql
mysql -h %DB_HOST% -u %DB_USER% -p%DB_PASSWORD% %DB_NAME% < "%SCRIPT_DIR%populate_accessibility_data.sql"
if %errorlevel% neq 0 (
    echo    ❌ Datos de accesibilidad - Error al ejecutar
    echo.
    pause
    exit /b 1
)
echo    ✅ Datos de accesibilidad - Completado exitosamente
echo.

REM Datos de muestra
echo 📝 Ejecutando: Datos de muestra
echo    Archivo: %DB_SCRIPTS_DIR%sample_data.sql
mysql -h %DB_HOST% -u %DB_USER% -p%DB_PASSWORD% %DB_NAME% < "%DB_SCRIPTS_DIR%sample_data.sql"
if %errorlevel% neq 0 (
    echo    ❌ Datos de muestra - Error al ejecutar
    echo.
    pause
    exit /b 1
)
echo    ✅ Datos de muestra - Completado exitosamente
echo.

REM Datos de prueba
echo 📝 Ejecutando: Datos de prueba
echo    Archivo: %SCRIPT_DIR%create_test_data.sql
mysql -h %DB_HOST% -u %DB_USER% -p%DB_PASSWORD% %DB_NAME% < "%SCRIPT_DIR%create_test_data.sql"
if %errorlevel% neq 0 (
    echo    ❌ Datos de prueba - Error al ejecutar
    echo.
    pause
    exit /b 1
)
echo    ✅ Datos de prueba - Completado exitosamente
echo.

echo 🎉 Todos los scripts ejecutados exitosamente!
echo.

REM Mostrar estadísticas finales
echo 📊 Estadísticas finales de la base de datos:
echo.

REM Contar tablas
for /f "tokens=*" %%i in ('mysql -h %DB_HOST% -u %DB_USER% -p%DB_PASSWORD% %DB_NAME% -e "SELECT COUNT(*) FROM information_schema.TABLES WHERE TABLE_SCHEMA = '%DB_NAME%'" -s -N') do set TABLE_COUNT=%%i
echo    📋 Tablas creadas: %TABLE_COUNT%

REM Contar usuarios
for /f "tokens=*" %%i in ('mysql -h %DB_HOST% -u %DB_USER% -p%DB_PASSWORD% %DB_NAME% -e "SELECT COUNT(*) FROM users" -s -N 2^>nul') do set USER_COUNT=%%i
if "%USER_COUNT%"=="" set USER_COUNT=0
echo    👥 Usuarios: %USER_COUNT%

REM Contar perfiles de voz
for /f "tokens=*" %%i in ('mysql -h %DB_HOST% -u %DB_USER% -p%DB_PASSWORD% %DB_NAME% -e "SELECT COUNT(*) FROM voice_profiles" -s -N 2^>nul') do set VOICE_COUNT=%%i
if "%VOICE_COUNT%"=="" set VOICE_COUNT=0
echo    🎤 Perfiles de voz: %VOICE_COUNT%

REM Contar matches
for /f "tokens=*" %%i in ('mysql -h %DB_HOST% -u %DB_USER% -p%DB_PASSWORD% %DB_NAME% -e "SELECT COUNT(*) FROM matches" -s -N 2^>nul') do set MATCH_COUNT=%%i
if "%MATCH_COUNT%"=="" set MATCH_COUNT=0
echo    💕 Matches: %MATCH_COUNT%

REM Contar mensajes
for /f "tokens=*" %%i in ('mysql -h %DB_HOST% -u %DB_USER% -p%DB_PASSWORD% %DB_NAME% -e "SELECT COUNT(*) FROM messages" -s -N 2^>nul') do set MESSAGE_COUNT=%%i
if "%MESSAGE_COUNT%"=="" set MESSAGE_COUNT=0
echo    💬 Mensajes: %MESSAGE_COUNT%

echo.

REM Verificación final
echo 🔍 Verificación final de la configuración...
echo.

echo 📋 Verificando tablas críticas:
echo.

REM Verificar tabla users
mysql -h %DB_HOST% -u %DB_USER% -p%DB_PASSWORD% %DB_NAME% -e "DESCRIBE users" >nul 2>&1
if %errorlevel% equ 0 (
    for /f "tokens=*" %%i in ('mysql -h %DB_HOST% -u %DB_USER% -p%DB_PASSWORD% %DB_NAME% -e "SELECT COUNT(*) FROM users" -s -N') do set USERS_COUNT=%%i
    echo    ✅ users: %USERS_COUNT% registros
) else (
    echo    ❌ users: No encontrada
)

REM Verificar tabla profiles
mysql -h %DB_HOST% -u %DB_USER% -p%DB_PASSWORD% %DB_NAME% -e "DESCRIBE profiles" >nul 2>&1
if %errorlevel% equ 0 (
    for /f "tokens=*" %%i in ('mysql -h %DB_HOST% -u %DB_USER% -p%DB_PASSWORD% %DB_NAME% -e "SELECT COUNT(*) FROM profiles" -s -N') do set PROFILES_COUNT=%%i
    echo    ✅ profiles: %PROFILES_COUNT% registros
) else (
    echo    ❌ profiles: No encontrada
)

REM Verificar tabla matches
mysql -h %DB_HOST% -u %DB_USER% -p%DB_PASSWORD% %DB_NAME% -e "DESCRIBE matches" >nul 2>&1
if %errorlevel% equ 0 (
    for /f "tokens=*" %%i in ('mysql -h %DB_HOST% -u %DB_USER% -p%DB_PASSWORD% %DB_NAME% -e "SELECT COUNT(*) FROM matches" -s -N') do set MATCHES_COUNT=%%i
    echo    ✅ matches: %MATCHES_COUNT% registros
) else (
    echo    ❌ matches: No encontrada
)

REM Verificar tabla messages
mysql -h %DB_HOST% -u %DB_USER% -p%DB_PASSWORD% %DB_NAME% -e "DESCRIBE messages" >nul 2>&1
if %errorlevel% equ 0 (
    for /f "tokens=*" %%i in ('mysql -h %DB_HOST% -u %DB_USER% -p%DB_PASSWORD% %DB_NAME% -e "SELECT COUNT(*) FROM messages" -s -N') do set MESSAGES_COUNT=%%i
    echo    ✅ messages: %MESSAGES_COUNT% registros
) else (
    echo    ❌ messages: No encontrada
)

REM Verificar tabla voice_profiles
mysql -h %DB_HOST% -u %DB_USER% -p%DB_PASSWORD% %DB_NAME% -e "DESCRIBE voice_profiles" >nul 2>&1
if %errorlevel% equ 0 (
    for /f "tokens=*" %%i in ('mysql -h %DB_HOST% -u %DB_USER% -p%DB_PASSWORD% %DB_NAME% -e "SELECT COUNT(*) FROM voice_profiles" -s -N') do set VOICE_PROFILES_COUNT=%%i
    echo    ✅ voice_profiles: %VOICE_PROFILES_COUNT% registros
) else (
    echo    ❌ voice_profiles: No encontrada
)

REM Verificar tabla accessibility_preferences
mysql -h %DB_HOST% -u %DB_USER% -p%DB_PASSWORD% %DB_NAME% -e "DESCRIBE accessibility_preferences" >nul 2>&1
if %errorlevel% equ 0 (
    for /f "tokens=*" %%i in ('mysql -h %DB_HOST% -u %DB_USER% -p%DB_PASSWORD% %DB_NAME% -e "SELECT COUNT(*) FROM accessibility_preferences" -s -N') do set ACCESS_PREF_COUNT=%%i
    echo    ✅ accessibility_preferences: %ACCESS_PREF_COUNT% registros
) else (
    echo    ❌ accessibility_preferences: No encontrada
)

echo.

echo 🚀 Base de datos configurada exitosamente!
echo.
echo 📝 Siguientes pasos:
echo    1. Inicia el backend: cd backend && npm run dev
echo    2. Prueba los endpoints con Postman o curl
echo    3. Inicia el frontend: cd frontend && npm start
echo.
echo 🔗 Endpoints clave para probar:
echo    POST /api/auth/register - Registro de usuario
echo    POST /api/auth/login - Login tradicional
echo    POST /api/auth/voice-login - Login por voz
echo    GET /api/matches/discover - Descubrir perfiles
echo    GET /api/users/profile - Obtener perfil
echo    GET /api/voice/recognize - Reconocer comando de voz
echo.
echo ♿ TinderCiegos - Accesibilidad lista para usar
echo 🎯 ¡Buena suerte con tu app de citas accesible!
echo.

REM Opcional: Crear archivo de configuración para el backend
if "%1"=="--create-env" (
    echo 📝 Creando archivo .env para el backend...
    
    echo # Database Configuration > "%DB_SCRIPTS_DIR%..\backend\.env"
    echo DB_HOST=%DB_HOST% >> "%DB_SCRIPTS_DIR%..\backend\.env"
    echo DB_USER=%DB_USER% >> "%DB_SCRIPTS_DIR%..\backend\.env"
    echo DB_PASSWORD=%DB_PASSWORD% >> "%DB_SCRIPTS_DIR%..\backend\.env"
    echo DB_NAME=%DB_NAME% >> "%DB_SCRIPTS_DIR%..\backend\.env"
    echo. >> "%DB_SCRIPTS_DIR%..\backend\.env"
    echo # JWT Configuration >> "%DB_SCRIPTS_DIR%..\backend\.env"
    echo JWT_SECRET=your-super-secret-jwt-key-change-this-in-production >> "%DB_SCRIPTS_DIR%..\backend\.env"
    echo JWT_REFRESH_SECRET=your-super-secret-refresh-key-change-this-in-production >> "%DB_SCRIPTS_DIR%..\backend\.env"
    echo. >> "%DB_SCRIPTS_DIR%..\backend\.env"
    echo # Server Configuration >> "%DB_SCRIPTS_DIR%..\backend\.env"
    echo PORT=3000 >> "%DB_SCRIPTS_DIR%..\backend\.env"
    echo NODE_ENV=development >> "%DB_SCRIPTS_DIR%..\backend\.env"
    echo FRONTEND_URL=http://localhost:4200 >> "%DB_SCRIPTS_DIR%..\backend\.env"
    echo. >> "%DB_SCRIPTS_DIR%..\backend\.env"
    echo # Google Cloud Services (opcional) >> "%DB_SCRIPTS_DIR%..\backend\.env"
    echo GOOGLE_CLOUD_PROJECT_ID=tinderciegos >> "%DB_SCRIPTS_DIR%..\backend\.env"
    echo GOOGLE_APPLICATION_CREDENTIALS=./service-account.json >> "%DB_SCRIPTS_DIR%..\backend\.env"
    echo. >> "%DB_SCRIPTS_DIR%..\backend\.env"
    echo # Voice Services >> "%DB_SCRIPTS_DIR%..\backend\.env"
    echo VOICE_RECOGNITION_ENABLED=true >> "%DB_SCRIPTS_DIR%..\backend\.env"
    echo VOICE_TTS_ENABLED=true >> "%DB_SCRIPTS_DIR%..\backend\.env"
    echo VOICE_MAX_FILE_SIZE_MB=10 >> "%DB_SCRIPTS_DIR%..\backend\.env"
    echo VOICE_MAX_MESSAGE_DURATION_SECONDS=60 >> "%DB_SCRIPTS_DIR%..\backend\.env"
    echo. >> "%DB_SCRIPTS_DIR%..\backend\.env"
    echo # Accessibility >> "%DB_SCRIPTS_DIR%..\backend\.env"
    echo ACCESSIBILITY_HIGH_CONTRAST_ENABLED=true >> "%DB_SCRIPTS_DIR%..\backend\.env"
    echo ACCESSIBILITY_LARGE_TEXT_ENABLED=true >> "%DB_SCRIPTS_DIR%..\backend\.env"
    echo ACCESSIBILITY_SCREEN_READER_OPTIMIZED=true >> "%DB_SCRIPTS_DIR%..\backend\.env"
    echo ACCESSIBILITY_VOICE_COMMANDS_ENABLED=true >> "%DB_SCRIPTS_DIR%..\backend\.env"
    echo ACCESSIBILITY_HAPTIC_FEEDBACK_ENABLED=true >> "%DB_SCRIPTS_DIR%..\backend\.env"
    echo. >> "%DB_SCRIPTS_DIR%..\backend\.env"
    echo # Rate Limiting >> "%DB_SCRIPTS_DIR%..\backend\.env"
    echo RATE_LIMIT_WINDOW_MS=900000 >> "%DB_SCRIPTS_DIR%..\backend\.env"
    echo RATE_LIMIT_MAX_REQUESTS=100 >> "%DB_SCRIPTS_DIR%..\backend\.env"
    echo. >> "%DB_SCRIPTS_DIR%..\backend\.env"
    echo # File Upload >> "%DB_SCRIPTS_DIR%..\backend\.env"
    echo MAX_FILE_SIZE_MB=10 >> "%DB_SCRIPTS_DIR%..\backend\.env"
    echo UPLOAD_PATH=./uploads >> "%DB_SCRIPTS_DIR%..\backend\.env"
    
    echo    ✅ Archivo .env creado en backend\.env
    echo    💡 Edita las variables según tu configuración
    echo.
)

echo ✨ Script completado exitosamente! ✨
echo.
pause
#!/bin/bash

# Script para ejecutar todos los scripts de base de datos en orden correcto
# TinderCiegos - Database Setup Script

echo "🚀 Iniciando configuración de la base de datos para TinderCiegos..."
echo "📅 Fecha: $(date)"
echo "👤 Usuario: $(whoami)"
echo "🖥️  Sistema: $(uname -s)"
echo ""

# Configuración de la base de datos
DB_HOST=${DB_HOST:-"localhost"}
DB_USER=${DB_USER:-"root"}
DB_PASSWORD=${DB_PASSWORD:-""}
DB_NAME=${DB_NAME:-"tinderciegos"}

echo "📊 Configuración de la base de datos:"
echo "   Host: $DB_HOST"
echo "   Usuario: $DB_USER"
echo "   Base de datos: $DB_NAME"
echo ""

# Función para ejecutar script SQL
execute_sql_script() {
    local script_file=$1
    local description=$2
    
    echo "📝 Ejecutando: $description"
    echo "   Archivo: $script_file"
    
    if mysql -h "$DB_HOST" -u "$DB_USER" -p"$DB_PASSWORD" "$DB_NAME" < "$script_file"; then
        echo "   ✅ $description - Completado exitosamente"
        echo ""
        return 0
    else
        echo "   ❌ $description - Error al ejecutar"
        echo ""
        return 1
    fi
}

# Función para verificar si la base de datos existe
check_database() {
    echo "🔍 Verificando si la base de datos '$DB_NAME' existe..."
    
    if mysql -h "$DB_HOST" -u "$DB_USER" -p"$DB_PASSWORD" -e "USE $DB_NAME" 2>/dev/null; then
        echo "   ✅ Base de datos '$DB_NAME' encontrada"
        echo ""
        return 0
    else
        echo "   ❌ Base de datos '$DB_NAME' no encontrada"
        echo "   💡 Por favor, crea la base de datos primero:"
        echo "      CREATE DATABASE $DB_NAME CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
        echo ""
        return 1
    fi
}

# Función para verificar conexión
check_connection() {
    echo "🔍 Verificando conexión a la base de datos..."
    
    if mysql -h "$DB_HOST" -u "$DB_USER" -p"$DB_PASSWORD" -e "SELECT 1" 2>/dev/null; then
        echo "   ✅ Conexión exitosa"
        echo ""
        return 0
    else
        echo "   ❌ Error de conexión"
        echo "   💡 Verifica tus credenciales de MySQL"
        echo ""
        return 1
    fi
}

# Función para mostrar estadísticas finales
show_final_stats() {
    echo "📊 Estadísticas finales de la base de datos:"
    echo ""
    
    # Contar tablas
    local table_count=$(mysql -h "$DB_HOST" -u "$DB_USER" -p"$DB_PASSWORD" "$DB_NAME" -e "SELECT COUNT(*) FROM information_schema.TABLES WHERE TABLE_SCHEMA = '$DB_NAME'" -s -N)
    echo "   📋 Tablas creadas: $table_count"
    
    # Contar usuarios
    local user_count=$(mysql -h "$DB_HOST" -u "$DB_USER" -p"$DB_PASSWORD" "$DB_NAME" -e "SELECT COUNT(*) FROM users" -s -N 2>/dev/null || echo "0")
    echo "   👥 Usuarios: $user_count"
    
    # Contar perfiles de voz
    local voice_count=$(mysql -h "$DB_HOST" -u "$DB_USER" -p"$DB_PASSWORD" "$DB_NAME" -e "SELECT COUNT(*) FROM voice_profiles" -s -N 2>/dev/null || echo "0")
    echo "   🎤 Perfiles de voz: $voice_count"
    
    # Contar matches
    local match_count=$(mysql -h "$DB_HOST" -u "$DB_USER" -p"$DB_PASSWORD" "$DB_NAME" -e "SELECT COUNT(*) FROM matches" -s -N 2>/dev/null || echo "0")
    echo "   💕 Matches: $match_count"
    
    # Contar mensajes
    local message_count=$(mysql -h "$DB_HOST" -u "$DB_USER" -p"$DB_PASSWORD" "$DB_NAME" -e "SELECT COUNT(*) FROM messages" -s -N 2>/dev/null || echo "0")
    echo "   💬 Mensajes: $message_count"
    
    echo ""
}

# Función para mostrar tablas creadas
show_tables() {
    echo "📋 Tablas en la base de datos '$DB_NAME':"
    echo ""
    
    mysql -h "$DB_HOST" -u "$DB_USER" -p"$DB_PASSWORD" "$DB_NAME" -e "SHOW TABLES" 2>/dev/null | while read -r table; do
        if [[ "$table" != "Tables_in_$DB_NAME" ]]; then
            local count=$(mysql -h "$DB_HOST" -u "$DB_USER" -p"$DB_PASSWORD" "$DB_NAME" -e "SELECT COUNT(*) FROM $table" -s -N 2>/dev/null || echo "0")
            echo "   📄 $table: $count registros"
        fi
    done
    echo ""
}

# Inicio del script
echo "🎯 TinderCiegos - Database Setup Script"
echo "=========================================="
echo ""

# Verificar conexión
if ! check_connection; then
    exit 1
fi

# Verificar base de datos
if ! check_database; then
    exit 1
fi

# Directorio de scripts
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DB_SCRIPTS_DIR="$(dirname "$SCRIPT_DIR")/database"

echo "📁 Directorio de scripts: $DB_SCRIPTS_DIR"
echo ""

# Lista de scripts a ejecutar en orden
declare -a scripts=(
    "$DB_SCRIPTS_DIR/schema.sql:Schema principal"
    "$DB_SCRIPTS_DIR/accessibility_schema.sql:Schema de accesibilidad"
    "$DB_SCRIPTS_DIR/scripts/create_missing_tables.sql:Tablas adicionales"
    "$DB_SCRIPTS_DIR/scripts/populate_accessibility_data.sql:Datos de accesibilidad"
    "$DB_SCRIPTS_DIR/sample_data.sql:Datos de muestra"
    "$DB_SCRIPTS_DIR/scripts/create_test_data.sql:Datos de prueba"
)

# Ejecutar scripts en orden
echo "🔄 Ejecutando scripts en orden..."
echo ""

for script_info in "${scripts[@]}"; do
    IFS=':' read -r script_file description <<< "$script_info"
    
    if [[ -f "$script_file" ]]; then
        if ! execute_sql_script "$script_file" "$description"; then
            echo "❌ Error crítico en $description"
            echo "🛑 Deteniendo ejecución"
            exit 1
        fi
    else
        echo "⚠️  Archivo no encontrado: $script_file"
        echo "   Saltando $description"
        echo ""
    fi
done

echo "🎉 Todos los scripts ejecutados exitosamente!"
echo ""

# Mostrar estadísticas finales
show_final_stats

# Mostrar tablas creadas
show_tables

# Verificación final
echo "🔍 Verificación final de la configuración..."
echo ""

# Verificar tablas críticas
echo "📋 Verificando tablas críticas:"

critical_tables=("users" "profiles" "matches" "messages" "voice_profiles" "accessibility_preferences" "voice_commands")

for table in "${critical_tables[@]}"; do
    if mysql -h "$DB_HOST" -u "$DB_USER" -p"$DB_PASSWORD" "$DB_NAME" -e "DESCRIBE $table" >/dev/null 2>&1; then
        local count=$(mysql -h "$DB_HOST" -u "$DB_USER" -p"$DB_PASSWORD" "$DB_NAME" -e "SELECT COUNT(*) FROM $table" -s -N)
        echo "   ✅ $table: $count registros"
    else
        echo "   ❌ $table: No encontrada"
    fi
done

echo ""
echo "🚀 Base de datos configurada exitosamente!"
echo ""
echo "📝 Siguientes pasos:"
echo "   1. Inicia el backend: cd backend && npm run dev"
echo "   2. Prueba los endpoints con Postman o curl"
echo "   3. Inicia el frontend: cd frontend && npm start"
echo ""
echo "🔗 Endpoints clave para probar:"
echo "   POST /api/auth/register - Registro de usuario"
echo "   POST /api/auth/login - Login tradicional"
echo "   POST /api/auth/voice-login - Login por voz"
echo "   GET /api/matches/discover - Descubrir perfiles"
echo "   GET /api/users/profile - Obtener perfil"
echo "   GET /api/voice/recognize - Reconocer comando de voz"
echo ""
echo "♿ TinderCiegos - Accesibilidad lista para usar"
echo "🎯 ¡Buena suerte con tu app de citas accesible!"
echo ""

# Opcional: Crear archivo de configuración para el backend
if [[ "$1" == "--create-env" ]]; then
    echo "📝 Creando archivo .env para el backend..."
    
    cat > "$DB_SCRIPTS_DIR/../backend/.env" << EOF
# Database Configuration
DB_HOST=$DB_HOST
DB_USER=$DB_USER
DB_PASSWORD=$DB_PASSWORD
DB_NAME=$DB_NAME

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_REFRESH_SECRET=your-super-secret-refresh-key-change-this-in-production

# Server Configuration
PORT=3000
NODE_ENV=development
FRONTEND_URL=http://localhost:4200

# Google Cloud Services (opcional)
GOOGLE_CLOUD_PROJECT_ID=tinderciegos
GOOGLE_APPLICATION_CREDENTIALS=./service-account.json

# Voice Services
VOICE_RECOGNITION_ENABLED=true
VOICE_TTS_ENABLED=true
VOICE_MAX_FILE_SIZE_MB=10
VOICE_MAX_MESSAGE_DURATION_SECONDS=60

# Accessibility
ACCESSIBILITY_HIGH_CONTRAST_ENABLED=true
ACCESSIBILITY_LARGE_TEXT_ENABLED=true
ACCESSIBILITY_SCREEN_READER_OPTIMIZED=true
ACCESSIBILITY_VOICE_COMMANDS_ENABLED=true
ACCESSIBILITY_HAPTIC_FEEDBACK_ENABLED=true

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# File Upload
MAX_FILE_SIZE_MB=10
UPLOAD_PATH=./uploads
EOF
    
    echo "   ✅ Archivo .env creado en backend/.env"
    echo "   💡 Edita las variables según tu configuración"
    echo ""
fi

echo "✨ Script completado exitosamente! ✨"
#!/bin/bash

echo "🔥 Deteniendo servidor TinderCiegos existente..."
pkill -f "node server.js" 2>/dev/null || true
sleep 2

echo "🚀 Iniciando servidor TinderCiegos con CORS corregido..."
cd "$(dirname "$0")/backend"
node server.js &
SERVER_PID=$!

echo "⏳ Esperando 3 segundos para que el servidor inicie..."
sleep 3

echo "🌐 Abriendo interfaz de demo..."
if command -v xdg-open > /dev/null; then
    xdg-open "$(dirname "$0")/demo.html"
elif command -v open > /dev/null; then
    open "$(dirname "$0")/demo.html"
elif command -v start > /dev/null; then
    start "$(dirname "$0")/demo.html"
else
    echo "No se pudo abrir el navegador automáticamente. Abre manualmente:"
    echo "$(dirname "$0")/demo.html"
fi

echo "✅ TinderCiegos iniciado correctamente!"
echo "📍 Backend: http://localhost:5000"
echo "🎮 Demo: $(dirname "$0")/demo.html"
echo "Servidor corriendo con PID: $SERVER_PID"
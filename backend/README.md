# TinderCiegos Backend

Backend API para TinderCiegos - Aplicación de citas con enfoque en voz para usuarios con discapacidad visual.

## Características

- **Node.js/Express** con TypeScript
- **Autenticación JWT** con tokens de acceso y refresh
- **Base de datos MySQL** con pool de conexiones
- **Socket.io** para chat en tiempo real
- **Integración Google Cloud** para voz (Speech-to-Text y Text-to-Speech)
- **Middleware de seguridad** con rate limiting y headers de seguridad
- **Middleware de accesibilidad** con soporte para lectores de pantalla
- **Validación de datos** con express-validator
- **Subida de archivos** con multer para perfiles de voz

## Instalación

```bash
cd backend
npm install
```

## Configuración

1. Copiar `.env.example` a `.env`
2. Configurar variables de entorno según sea necesario
3. Para desarrollo sin base de datos: `SKIP_DB=true`

## Scripts

- `npm run dev` - Servidor de desarrollo con nodemon
- `npm run build` - Compilar TypeScript a JavaScript
- `npm start` - Ejecutar versión compilada
- `npm test` - Ejecutar tests (por configurar)
- `npm run performance-test` - Pruebas de rendimiento con Artillery
- `npm run security-test` - Auditoría de seguridad

## Estructura del Proyecto

```
src/
├── config/          # Configuración de base de datos y aplicación
├── controllers/     # Lógica de controladores
├── middleware/      # Middleware personalizado
├── routes/         # Definición de rutas API
├── services/       # Lógica de negocio
└── types/         # Definiciones de TypeScript
```

## Endpoints API

### Autenticación
- `POST /api/auth/register` - Registro de usuario
- `POST /api/auth/login` - Inicio de sesión
- `POST /api/auth/refresh` - Refrescar token
- `POST /api/auth/logout` - Cerrar sesión

### Usuarios
- `GET /api/users/profile` - Obtener perfil
- `PUT /api/users/profile` - Actualizar perfil

### Voz
- `POST /api/voice/profile` - Subir perfil de voz
- `POST /api/voice/speech-to-text` - Convertir voz a texto
- `POST /api/voice/text-to-speech` - Convertir texto a voz

### Matches
- `GET /api/matches` - Obtener matches
- `POST /api/matches/:profileId/like` - Dar like
- `POST /api/matches/:profileId/reject` - Rechazar perfil

## Características de Accesibilidad

- Todas las respuestas incluyen campo `accessibility.screenReader`
- Headers personalizados para clientes accesibles
- Soporte para navegación por voz
- Estructura de respuesta consistente

## Socket.io Events

- `join-room` - Unirse a sala de chat
- `voice-message` - Mensaje de voz
- `text-message` - Mensaje de texto

## Seguridad

- Rate limiting configurable
- Headers de seguridad con Helmet
- Validación de entrada
- JWT con expiración
- CORS configurado
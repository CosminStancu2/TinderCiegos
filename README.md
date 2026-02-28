# TinderCiegos - Aplicación de Citas Accesible

## 📱 Descripción
Aplicación de citas voice-first diseñada específicamente para personas ciegas y con discapacidad visual. Ofrece una experiencia completamente accesible mediante comandos de voz, descripciones de audio, y multi-modal interface.

## ♿ Misión de Accesibilidad
TinderCiegos está comprometido con la inclusión digital, proporcionando una plataforma de citas totalmente accesible que elimina barreras visuales yprioriza la voz como principal medio de interacción.

## 🛠 Tech Stack (Accessibility-First)
- **Frontend**: Angular 21+ + Accessibility CDK + Web Speech API
- **Backend**: Node.js + Express + Voice Processing APIs
- **Database**: MySQL 8.0 + Voice-Centric Schema
- **Auth**: JWT + Voice Biometrics + bcrypt
- **Real-time**: Socket.io + Voice Chat
- **Voice**: Speech Recognition + Text-to-Speech + Audio Descriptions
- **Accessibility**: Screen Reader Support + Braille Display + Haptic Feedback
- **Testing**: Accessibility Testing + User Testing with Blind Users

## 🚀 MVP Features (Accessibility-First)
- ✅ **Voice Profile Creation**: Grabación de voz para perfiles
- ✅ **Audio Descriptions**: AI-generated descriptions para perfiles
- ✅ **Voice Commands**: Navegación completa por comandos de voz
- ✅ **Screen Reader Support**: Optimizado para JAWS, NVDA, VoiceOver, TalkBack
- ✅ **Keyboard Navigation**: Navegación completa sin ratón
- ✅ **Voice Matching**: Algoritmo basado en características vocales
- ✅ **Voice-First Chat**: Mensajería por voz + text-to-speech
- ✅ **Braille Display Support**: Compatibilidad con displays braille
- ✅ **Haptic Feedback**: Feedback táctil para acciones
- ✅ **Multi-Modal Interface**: Adaptable a necesidades del usuario
- ✅ **Voice Biometrics**: Autenticación segura por voz
- ✅ **Audio Notifications**: Notificaciones habladas en tiempo real

## 📁 Estructura del Proyecto
```
TinderCiegos/
├── backend/          # API Node.js + Express
├── frontend/         # App Angular
├── database/         # Scripts MySQL
├── docs/            # Documentación
└── README.md
```

## 🏃‍♂️ Quick Start
```bash
# Backend (con soporte de voz)
cd backend && npm install && npm run dev

# Frontend (accessibility-first)
cd frontend && npm install && npm start

# Database (schema para accesibilidad)
mysql -u root -p < database/schema.sql
mysql -u root -p < database/accessibility_schema.sql
```

## 🔊 Voice Commands Examples
```bash
# Navegación
"Mostrar siguiente perfil"
"Me gusta este perfil"
"Enviar mensaje de voz"
"Describir este perfil"

# Acciones
"Crear perfil de voz"
"Iniciar chat de voz"
"Abrir configuración de accesibilidad"
"Activar modo braille"
```

## 🔐 Seguridad & Privacidad
- Encriptación E2E en mensajes de voz
- JWT con refresh tokens + Voice Biometrics
- bcrypt para passwords + voice authentication
- Rate limiting en APIs
- Input validation y sanitización
- Protección de datos de voz (GDPR compliant)
- Encriptación de audio almacenado
- Privacy controls para biometric data

## ♿ Features de Accesibilidad
- **WCAG 2.2 Level AA** compliance
- **Screen Reader** optimization (VoiceOver, TalkBack, JAWS, NVDA)
- **Voice Control** completo de la aplicación
- **Braille Display** support via Bluetooth
- **Haptic Feedback** para confirmación de acciones
- **High Contrast** mode customization
- **Text-to-Speech** con natural voice synthesis
- **Keyboard Navigation** sin necesidad de ratón
- **Voice Commands** en español e inglés
- **Audio Descriptions** AI-generated para contenido visual
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config';
import { database } from './config/database';
import { SecurityMiddleware } from './middleware/security.middleware';
import { AccessibilityMiddleware } from './middleware/accessibility.middleware';
import { ErrorHandlerMiddleware } from './middleware/error.middleware';
import { ResponseMiddleware } from './middleware/response.middleware';
import { ValidationMiddleware } from './middleware/validation.middleware';
import { rateLimiters } from './middleware/rate-limit.middleware';
import { HealthCheckMiddleware } from './middleware/health.middleware';
import { setupSwagger } from './config/swagger';

import { authRoutes } from './routes/auth.routes';
import { userRoutes } from './routes/user.routes';
import { voiceRoutes } from './routes/voice.routes';
import { matchRoutes } from './routes/match.routes';
import { healthRoutes } from './routes/health.routes';
import { messageRoutes } from './routes/message.routes';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { WebSocketService } from './services/websocket.service';
import { ServiceContainer } from './services/service-container';

// Initialize service container
ServiceContainer.getInstance();

const app = express();
const server = createServer(app);
const io = new SocketIOServer(server, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:4200",
    methods: ["GET", "POST"]
  }
});

// Initialize WebSocket service
WebSocketService.getInstance(io);

// Basic security
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", "ws:", "wss:"],
    },
  },
}));

// CORS and security headers
app.use(ResponseMiddleware.addCorsHeaders);
app.use(ResponseMiddleware.addSecurityHeaders);
app.use(ResponseMiddleware.addApiVersion);

// Request tracking and logging
app.use(HealthCheckMiddleware.requestId);
app.use(HealthCheckMiddleware.version);
app.use(ErrorHandlerMiddleware.requestLogger);
app.use(ErrorHandlerMiddleware.responseTime);
app.use(ErrorHandlerMiddleware.performanceLogger);

// Body parsing with size limits
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Input sanitization
app.use(ValidationMiddleware.sanitizeInput);

// Rate limiting
app.use(rateLimiters.general);

// Accessibility middleware
app.use(AccessibilityMiddleware.addAccessibilityHeaders);
app.use(AccessibilityMiddleware.formatResponse);
app.use(AccessibilityMiddleware.voiceNavigationSupport);

// API Documentation
setupSwagger(app);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'TinderCiegos API - Voice-first dating app for visually impaired users',
    data: {
      version: process.env.API_VERSION || '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      documentation: '/api-docs',
      endpoints: {
        auth: '/api/auth',
        users: '/api/users',
        matches: '/api/matches',
        messages: '/api/messages',
        voice: '/api/voice',
        health: '/health'
      }
    },
    accessibility: {
      screenReader: 'Bienvenido a la API de TinderCiegos - Aplicación de citas con voz para personas con discapacidad visual'
    }
  });
});

// Health check endpoints
app.use('/health', healthRoutes);
app.get('/status', HealthCheckMiddleware.serviceStatus);

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/voice', voiceRoutes);
app.use('/api/matches', matchRoutes);
app.use('/api/messages', messageRoutes);

// WebSocket events are now handled by WebSocketService

// Error handling (must be last)
app.use(ErrorHandlerMiddleware.notFound);
app.use(ErrorHandlerMiddleware.handle);

const startServer = async (): Promise<void> => {
  try {
    await database.connect();
    
    server.listen(config.port, () => {
      console.log(`Server is running on port ${config.port}`);
      console.log(`Environment: ${config.nodeEnv}`);
      console.log('Accessibility features: ENABLED');
      console.log('Voice interface support: ENABLED');
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully');
  await database.disconnect();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully');
  await database.disconnect();
  process.exit(0);
});

startServer();

export { app, io };
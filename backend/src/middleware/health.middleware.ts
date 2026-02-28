import { Request, Response, NextFunction } from 'express';
import { ApiResponse } from '../types';

export class HealthCheckMiddleware {
  /**
   * Comprehensive health check endpoint
   */
  static healthCheck = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const timestamp = new Date().toISOString();
      const startTime = Date.now();

      // Check database connection (if available)
      let databaseStatus = 'healthy';
      let databaseResponseTime = 0;
      
      try {
        const dbStartTime = Date.now();
        // Add your database ping here
        // await database.ping();
        databaseResponseTime = Date.now() - dbStartTime;
      } catch (error) {
        databaseStatus = 'unhealthy';
      }

      // Check external services
      const externalServices = await HealthCheckMiddleware.checkExternalServices();

      // Check memory usage
      const memoryUsage = process.memoryUsage();
      const memoryUsagePercent = (memoryUsage.heapUsed / memoryUsage.heapTotal) * 100;

      // Check system resources
      const systemInfo = {
        uptime: process.uptime(),
        memory: {
          used: Math.round(memoryUsage.heapUsed / 1024 / 1024), // MB
          total: Math.round(memoryUsage.heapTotal / 1024 / 1024), // MB
          percentage: Math.round(memoryUsagePercent)
        },
        cpu: process.cpuUsage(),
        platform: process.platform,
        nodeVersion: process.version
      };

      // Overall status determination
      const isHealthy = 
        databaseStatus === 'healthy' &&
        memoryUsagePercent < 90 &&
        externalServices.every(service => service.status === 'healthy');

      const responseTime = Date.now() - startTime;

      const services: Record<string, any> = {
        database: {
          status: databaseStatus,
          responseTime: `${databaseResponseTime}ms`
        }
      };

      externalServices.forEach(service => {
        services[service.name] = {
          status: service.status,
          responseTime: service.responseTime ? `${service.responseTime}ms` : undefined,
          error: service.error
        };
      });

      const healthResponse: ApiResponse = {
        success: isHealthy,
        message: isHealthy ? 'Service is healthy' : 'Service is experiencing issues',
        data: {
          status: isHealthy ? 'healthy' : 'unhealthy',
          timestamp,
          responseTime: `${responseTime}ms`,
          version: process.env.API_VERSION || '1.0.0',
          environment: process.env.NODE_ENV || 'development',
          services,
          system: systemInfo
        },
        accessibility: {
          screenReader: isHealthy 
            ? 'Todos los sistemas funcionando correctamente' 
            : 'Algunos sistemas están experimentando problemas'
        },
        metadata: {
          timestamp: new Date().toISOString(),
          version: process.env.API_VERSION || '1.0.0',
          requestId: req.headers['x-request-id'] as string || 'health-check'
        }
      };

      const statusCode = isHealthy ? 200 : 503;
      res.status(statusCode).json(healthResponse);
    } catch (error) {
      const errorResponse: ApiResponse = {
        success: false,
        message: 'Health check failed',
        data: {
          status: 'unhealthy',
          error: error instanceof Error ? error.message : 'Unknown error'
        },
        accessibility: {
          screenReader: 'Error en la verificación de salud del sistema'
        },
        metadata: {
          timestamp: new Date().toISOString(),
          version: process.env.API_VERSION || '1.0.0',
          requestId: req.headers['x-request-id'] as string || 'health-check-error'
        }
      };

      res.status(503).json(errorResponse);
    }
  };

  /**
   * Simple liveness probe (for Kubernetes)
   */
  static livenessProbe = (req: Request, res: Response): void => {
    const response: ApiResponse = {
      success: true,
      message: 'Service is alive',
      data: {
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
      },
      accessibility: {
        screenReader: 'Servicio está activo'
      },
      metadata: {
        timestamp: new Date().toISOString(),
        version: process.env.API_VERSION || '1.0.0',
        requestId: req.headers['x-request-id'] as string || 'liveness-probe'
      }
    };

    res.status(200).json(response);
  };

  /**
   * Simple readiness probe (for Kubernetes)
   */
  static readinessProbe = async (req: Request, res: Response): Promise<void> => {
    try {
      // Check if service is ready to accept traffic
      const isReady = await HealthCheckMiddleware.checkReadiness();

      const response: ApiResponse = {
        success: isReady,
        message: isReady ? 'Service is ready' : 'Service is not ready',
        data: {
          status: isReady ? 'ready' : 'not-ready',
          timestamp: new Date().toISOString()
        },
        accessibility: {
          screenReader: isReady ? 'Servicio está listo' : 'Servicio no está listo'
        },
        metadata: {
          timestamp: new Date().toISOString(),
          version: process.env.API_VERSION || '1.0.0',
          requestId: req.headers['x-request-id'] as string || 'readiness-probe'
        }
      };

      const statusCode = isReady ? 200 : 503;
      res.status(statusCode).json(response);
    } catch (error) {
      res.status(503).json({
        success: false,
        message: 'Readiness check failed',
        accessibility: {
          screenReader: 'Error en la verificación de preparación del servicio'
        }
      });
    }
  };

  /**
   * Detailed service status endpoint
   */
  static serviceStatus = async (req: Request, res: Response): Promise<void> => {
    try {
      const services = await HealthCheckMiddleware.getAllServiceStatus();
      
      const response: ApiResponse = {
        success: true,
        message: 'Service status retrieved',
        data: {
          services,
          summary: {
            total: services.length,
            healthy: services.filter(s => s.status === 'healthy').length,
            unhealthy: services.filter(s => s.status === 'unhealthy').length,
            degraded: services.filter(s => s.status === 'degraded').length
          }
        },
        accessibility: {
          screenReader: `Estado de servicios: ${services.filter(s => s.status === 'healthy').length} saludables, ${services.filter(s => s.status === 'unhealthy').length} no saludables`
        },
        metadata: {
          timestamp: new Date().toISOString(),
          version: process.env.API_VERSION || '1.0.0',
          requestId: req.headers['x-request-id'] as string || 'service-status'
        }
      };

      res.json(response);
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve service status',
        accessibility: {
          screenReader: 'Error al obtener estado de los servicios'
        }
      });
    }
  };

  /**
   * Check external services
   */
  private static async checkExternalServices(): Promise<Array<{
    name: string;
    status: 'healthy' | 'unhealthy' | 'degraded';
    responseTime?: number;
    error?: string;
  }>> {
    const services = [];

    // Check Google Cloud Speech-to-Text API
    try {
      const startTime = Date.now();
      // Add actual health check for Speech API here
      // const speechClient = new SpeechClient();
      // await speechClient.getConfiguration();
      const responseTime = Date.now() - startTime;
      
      services.push({
        name: 'google-speech',
        status: 'healthy' as const,
        responseTime
      });
    } catch (error) {
      services.push({
        name: 'google-speech',
        status: 'unhealthy' as const,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }

    // Check Google Cloud Text-to-Speech API
    try {
      const startTime = Date.now();
      // Add actual health check for TTS API here
      // const ttsClient = new TextToSpeechClient();
      // await ttsClient.listVoices({});
      const responseTime = Date.now() - startTime;
      
      services.push({
        name: 'google-tts',
        status: 'healthy' as const,
        responseTime
      });
    } catch (error) {
      services.push({
        name: 'google-tts',
        status: 'unhealthy' as const,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }

    return services;
  }

  /**
   * Check if service is ready
   */
  private static async checkReadiness(): Promise<boolean> {
    try {
      // Check if required environment variables are set
      const requiredEnvVars = ['JWT_SECRET'];
      const allEnvVarsSet = requiredEnvVars.every(envVar => process.env[envVar]);
      
      if (!allEnvVarsSet) {
        return false;
      }

      // Add any other readiness checks here
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Get all service statuses
   */
  private static async getAllServiceStatus(): Promise<Array<{
    name: string;
    status: 'healthy' | 'unhealthy' | 'degraded';
    responseTime?: number;
    error?: string;
    details?: any;
  }>> {
    const services = [];
    
    // Database
    try {
      const startTime = Date.now();
      // await database.ping();
      const responseTime = Date.now() - startTime;
      
      services.push({
        name: 'database',
        status: 'healthy' as const,
        responseTime,
        details: {
          type: 'MySQL',
          version: process.env.DB_VERSION || 'Unknown'
        }
      });
    } catch (error) {
      services.push({
        name: 'database',
        status: 'unhealthy' as const,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }

    // Add external services
    services.push(...await HealthCheckMiddleware.checkExternalServices());

    return services;
  }

  /**
   * Request ID middleware for tracking
   */
  static requestId = (req: Request, res: Response, next: NextFunction): void => {
    const requestId = req.headers['x-request-id'] as string || 
                     `req-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    req.headers['x-request-id'] = requestId;
    res.setHeader('X-Request-ID', requestId);
    
    next();
  };

  /**
   * Version middleware
   */
  static version = (req: Request, res: Response, next: NextFunction): void => {
    res.setHeader('X-API-Version', process.env.API_VERSION || '1.0.0');
    next();
  };
}
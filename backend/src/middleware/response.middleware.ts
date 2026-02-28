import { Request, Response, NextFunction } from 'express';
import { ApiResponse } from '../types';

export interface StandardizedResponse {
  success: boolean;
  message: string;
  data?: any;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
  accessibility: {
    screenReader: string;
    voiceInstructions?: string;
  };
  metadata?: {
    timestamp: string;
    version: string;
    requestId: string;
  };
}

export class ResponseMiddleware {
  /**
   * Standard success response formatter
   */
  static success = (
    data: any = null,
    message: string = 'Request successful',
    accessibilityMessage: string = 'Solicitud exitosa',
    statusCode: number = 200,
    pagination?: any
  ) => {
    return (req: Request, res: Response, next: NextFunction): void => {
      const response: StandardizedResponse = {
        success: true,
        message,
        ...(data && { data }),
        ...(pagination && { pagination }),
        accessibility: {
          screenReader: accessibilityMessage,
          // Add voice instructions for complex operations
          ...(this.needsVoiceInstructions(req) && {
            voiceInstructions: this.getVoiceInstructions(req, data)
          })
        },
        metadata: {
          timestamp: new Date().toISOString(),
          version: process.env.API_VERSION || '1.0.0',
          requestId: req.headers['x-request-id'] as string || this.generateRequestId()
        }
      };

      res.status(statusCode).json(response);
    };
  };

  /**
   * Standard error response formatter
   */
  static error = (
    message: string,
    accessibilityMessage: string,
    statusCode: number = 400,
    errors?: any[]
  ) => {
    return (req: Request, res: Response, next: NextFunction): void => {
      const response: StandardizedResponse = {
        success: false,
        message,
        ...(errors && { data: { errors } }),
        accessibility: {
          screenReader: accessibilityMessage,
          voiceInstructions: this.getErrorVoiceInstructions(errors)
        },
        metadata: {
          timestamp: new Date().toISOString(),
          version: process.env.API_VERSION || '1.0.0',
          requestId: req.headers['x-request-id'] as string || this.generateRequestId()
        }
      };

      res.status(statusCode).json(response);
    };
  };

  /**
   * Paginated response helper
   */
  static paginated = (
    data: any[],
    page: number,
    limit: number,
    total: number,
    message: string = 'Data retrieved successfully',
    accessibilityMessage: string = 'Datos obtenidos exitosamente'
  ) => {
    const totalPages = Math.ceil(total / limit);
    const pagination = {
      page,
      limit,
      total,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1
    };

    return this.success(data, message, accessibilityMessage, 200, pagination);
  };

  /**
   * Created response helper (201)
   */
  static created = (
    data: any,
    message: string = 'Resource created successfully',
    accessibilityMessage: string = 'Recurso creado exitosamente'
  ) => {
    return this.success(data, message, accessibilityMessage, 201);
  };

  /**
   * No content response helper (204)
   */
  static noContent = (
    message: string = 'Operation completed successfully',
    accessibilityMessage: string = 'Operación completada exitosamente'
  ) => {
    return (req: Request, res: Response, next: NextFunction): void => {
      res.status(204).send();
    };
  };

  /**
   * Determine if response needs voice instructions
   */
  private static needsVoiceInstructions(req: Request): boolean {
    const voiceHeader = req.headers['x-voice-interface'];
    return voiceHeader === 'true' || req.query.voice === 'true';
  }

  /**
   * Generate voice instructions based on request and data
   */
  private static getVoiceInstructions(req: Request, data: any): string {
    const method = req.method.toLowerCase();
    const path = req.path.split('/').pop();

    switch (method) {
      case 'get':
        if (path === 'profile') {
          return 'Perfil de usuario cargado. Di "navegar perfil" para escuchar los detalles o "editar perfil" para hacer cambios.';
        }
        if (Array.isArray(data)) {
          return `Se encontraron ${data.length} resultados. Di "siguiente" o "anterior" para navegar entre ellos.`;
        }
        return 'Datos cargados exitosamente.';
      
      case 'post':
        return 'Recurso creado exitosamente. Di "ver detalles" para más información.';
      
      case 'put':
      case 'patch':
        return 'Recurso actualizado exitosamente. Di "confirmar cambios" para verificar.';
      
      case 'delete':
        return 'Recurso eliminado exitosamente.';
      
      default:
        return 'Operación completada exitosamente.';
    }
  }

  /**
   * Generate voice instructions for errors
   */
  private static getErrorVoiceInstructions(errors?: any[]): string {
    if (!errors || errors.length === 0) {
      return 'Por favor, verifica tu información e intenta nuevamente.';
    }

    if (errors.length === 1) {
      return `Error: ${errors[0]}. Di "repetir error" para escuchar nuevamente.`;
    }

    return `Se encontraron ${errors.length} errores. Di "listar errores" para escuchar todos los problemas.`;
  }

  /**
   * Generate unique request ID
   */
  private static generateRequestId(): string {
    return `req-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Add security headers to responses
   */
  static addSecurityHeaders = (req: Request, res: Response, next: NextFunction): void => {
    // Prevent clickjacking
    res.setHeader('X-Frame-Options', 'DENY');
    
    // Prevent MIME type sniffing
    res.setHeader('X-Content-Type-Options', 'nosniff');
    
    // Enable XSS protection
    res.setHeader('X-XSS-Protection', '1; mode=block');
    
    // Referrer policy
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    
    // Content Security Policy for API responses
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'none'; object-src 'none';"
    );

    next();
  };

  /**
   * Add API version header
   */
  static addApiVersion = (req: Request, res: Response, next: NextFunction): void => {
    res.setHeader('API-Version', process.env.API_VERSION || '1.0.0');
    next();
  };

  /**
   * Add CORS headers for API
   */
  static addCorsHeaders = (req: Request, res: Response, next: NextFunction): void => {
    const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:4200'];
    const origin = req.headers.origin;

    if (allowedOrigins.includes(origin || '')) {
      res.setHeader('Access-Control-Allow-Origin', origin || '*');
    }

    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Request-ID, X-Voice-Interface');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Max-Age', '86400'); // 24 hours

    if (req.method === 'OPTIONS') {
      res.status(200).send();
      return;
    }

    next();
  };
}
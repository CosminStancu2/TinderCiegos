import { Request, Response, NextFunction } from 'express';
import { ApiResponse } from '../types';
import { ApiError } from '../errors/api.errors';

export class ErrorHandlerMiddleware {
  /**
   * Global error handling middleware
   */
  static handle = (
    error: Error | ApiError,
    req: Request,
    res: Response,
    next: NextFunction
  ): void => {
    console.error('Error occurred:', {
      error: error.message,
      stack: error.stack,
      url: req.url,
      method: req.method,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      timestamp: new Date().toISOString()
    });

    let statusCode = 500;
    let message = 'Internal Server Error';
    let accessibilityMessage = 'Error interno del servidor';
    let errors: any[] | undefined;

    if (error instanceof ApiError) {
      statusCode = error.statusCode;
      message = error.message;
      accessibilityMessage = error.accessibilityMessage;
      errors = error.errors;
    } else {
      // Handle unexpected errors
      statusCode = 500;
      message = process.env.NODE_ENV === 'production' 
        ? 'Internal Server Error' 
        : error.message;
      accessibilityMessage = 'Error interno del servidor';
    }

    const response: ApiResponse = {
      success: false,
      message,
      ...(errors && { data: { errors } }),
      accessibility: {
        screenReader: accessibilityMessage,
        ...(process.env.NODE_ENV === 'development' && { 
          developerInfo: error.stack 
        })
      }
    };

    // Add correlation ID for debugging
    res.setHeader('X-Correlation-ID', this.generateCorrelationId());
    
    res.status(statusCode).json(response);
  };

  /**
   * 404 Not Found handler
   */
  static notFound = (req: Request, res: Response, next: NextFunction): void => {
    const response: ApiResponse = {
      success: false,
      message: `Route ${req.originalUrl} not found`,
      accessibility: {
        screenReader: `Ruta ${req.originalUrl} no encontrada`
      }
    };

    res.status(404).json(response);
  };

  /**
   * Async error wrapper for controller methods
   */
  static asyncHandler = (fn: Function) => {
    return (req: Request, res: Response, next: NextFunction) => {
      Promise.resolve(fn(req, res, next)).catch(next);
    };
  };

  /**
   * Generate correlation ID for request tracking
   */
  private static generateCorrelationId(): string {
    return `corr-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Log performance metrics for slow requests
   */
  static performanceLogger = (req: Request, res: Response, next: NextFunction): void => {
    const startTime = Date.now();
    
    res.on('finish', () => {
      const duration = Date.now() - startTime;
      
      // Log requests that take longer than 1 second
      if (duration > 1000) {
        console.warn('Slow request detected:', {
          method: req.method,
          url: req.originalUrl,
          duration: `${duration}ms`,
          statusCode: res.statusCode,
          ip: req.ip,
          userAgent: req.get('User-Agent')
        });
      }
    });

    next();
  };

  /**
   * Request logging middleware
   */
  static requestLogger = (req: Request, res: Response, next: NextFunction): void => {
    const timestamp = new Date().toISOString();
    
    console.info('Request received:', {
      timestamp,
      method: req.method,
      url: req.originalUrl,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      contentType: req.get('Content-Type'),
      contentLength: req.get('Content-Length')
    });

    // Log response when it's sent
    res.on('finish', () => {
      console.info('Response sent:', {
        timestamp: new Date().toISOString(),
        method: req.method,
        url: req.originalUrl,
        statusCode: res.statusCode,
        responseTime: `${res.get('X-Response-Time')}ms`,
        contentLength: res.get('Content-Length')
      });
    });

    next();
  };

  /**
   * Response time middleware
   */
  static responseTime = (req: Request, res: Response, next: NextFunction): void => {
    const startTime = Date.now();
    
    res.on('finish', () => {
      if (!res.headersSent) {
        const duration = Date.now() - startTime;
        res.setHeader('X-Response-Time', duration.toString());
      }
    });

    next();
  };
}
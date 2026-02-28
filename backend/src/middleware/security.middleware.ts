import { Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import { config } from '../config';
import { ApiResponse } from '../types';

export class SecurityMiddleware {
  public static rateLimiter = rateLimit({
    windowMs: config.rateLimit.windowMs,
    max: config.rateLimit.maxRequests,
    message: {
      success: false,
      message: 'Too many requests from this IP, please try again later',
      accessibility: {
        screenReader: 'Demasiadas solicitudes desde esta dirección IP, por favor intente más tarde'
      }
    } as ApiResponse,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req: Request, res: Response) => {
      const response: ApiResponse = {
        success: false,
        message: 'Too many requests from this IP, please try again later',
        accessibility: {
          screenReader: 'Demasiadas solicitudes desde esta dirección IP, por favor intente más tarde'
        }
      };
      res.status(429).json(response);
    }
  });

  public static authRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    message: {
      success: false,
      message: 'Too many authentication attempts, please try again later',
      accessibility: {
        screenReader: 'Demasiados intentos de autenticación, por favor intente más tarde'
      }
    } as ApiResponse,
    skipSuccessfulRequests: true
  });

  public static errorHandler = (error: Error, req: Request, res: Response, next: NextFunction): void => {
    console.error('Error:', error);

    const response: ApiResponse = {
      success: false,
      message: 'Internal server error',
      accessibility: {
        screenReader: 'Error interno del servidor'
      }
    };

    if (error.name === 'ValidationError') {
      response.message = 'Validation error';
      response.accessibility = {
        screenReader: 'Error de validación en los datos enviados'
      };
      res.status(400).json(response);
      return;
    }

    if (error.name === 'UnauthorizedError') {
      response.message = 'Unauthorized access';
      response.accessibility = {
        screenReader: 'Acceso no autorizado'
      };
      res.status(401).json(response);
      return;
    }

    res.status(500).json(response);
  };

  public static notFoundHandler = (req: Request, res: Response): void => {
    const response: ApiResponse = {
      success: false,
      message: 'Route not found',
      accessibility: {
        screenReader: 'Ruta no encontrada'
      }
    };
    res.status(404).json(response);
  };
}
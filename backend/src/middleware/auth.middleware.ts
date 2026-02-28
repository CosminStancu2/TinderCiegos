import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/auth.service';
import { ApiResponse, AuthRequest } from '../types';

export class AuthMiddleware {
  private static authService = AuthService.getInstance();

  public static authenticate = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const authHeader = req.headers.authorization as string;
      const token = this.authService.extractTokenFromHeader(authHeader);
      
      if (!token) {
        const response: ApiResponse = {
          success: false,
          message: 'Authentication required',
          accessibility: {
            screenReader: 'Se requiere autenticación para acceder a este recurso'
          }
        };
        res.status(401).json(response);
        return;
      }

      const decoded = this.authService.verifyAccessToken(token);
      req.user = {
        id: decoded.userId,
        email: decoded.email,
        password: '',
        createdAt: new Date(),
        updatedAt: new Date()
      };

      next();
    } catch (error) {
      const response: ApiResponse = {
        success: false,
        message: 'Invalid or expired token',
        accessibility: {
          screenReader: 'Token de autenticación inválido o expirado'
        }
      };
      res.status(401).json(response);
    }
  };

  public static optionalAuth = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const authHeader = req.headers.authorization as string;
      const token = this.authService.extractTokenFromHeader(authHeader);
      
      if (token) {
        const decoded = this.authService.verifyAccessToken(token);
        req.user = {
          id: decoded.userId,
          email: decoded.email,
          password: '',
          createdAt: new Date(),
          updatedAt: new Date()
        };
      }

      next();
    } catch (error) {
      next();
    }
  };
}
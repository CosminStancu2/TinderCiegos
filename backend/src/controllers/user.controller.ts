import { Request, Response } from 'express';
import { ApiResponse } from '../types';
import { 
  ApiError, 
  AuthenticationError, 
  NotFoundError, 
  ValidationError 
} from '../errors/api.errors';
import { UserService } from '../services/user.service';
import { MatchService } from '../services/match.service';

export class UserController {
  private static userService = UserService.getInstance();
  private static matchService = MatchService.getInstance();

  private static createSuccessResponse(
    data: any,
    message: string,
    accessibilityMessage: string,
    req: Request
  ): ApiResponse {
    return {
      success: true,
      message,
      data,
      accessibility: {
        screenReader: accessibilityMessage
      },
      metadata: {
        timestamp: new Date().toISOString(),
        version: process.env.API_VERSION || '1.0.0',
        requestId: req.headers['x-request-id'] as string || 'unknown'
      }
    };
  }

  private static createErrorResponse(
    error: any,
    req: Request,
    statusCode?: number
  ): ApiResponse {
    return {
      success: false,
      message: error.message || 'An error occurred',
      data: error.errors ? { errors: error.errors } : undefined,
      accessibility: {
        screenReader: error.accessibilityMessage || 'Ocurrió un error'
      },
      metadata: {
        timestamp: new Date().toISOString(),
        version: process.env.API_VERSION || '1.0.0',
        requestId: req.headers['x-request-id'] as string || 'unknown'
      }
    };
  }

  public static getProfile = async (req: Request & { user?: any }, res: Response): Promise<void> => {
    const userId = req.user?.id;

    try {
      if (!userId) {
        throw new AuthenticationError(
          'User not authenticated',
          'Usuario no autenticado'
        );
      }

      const userProfile = await this.userService.getUserById(userId);
      
      if (!userProfile) {
        throw new NotFoundError('User profile');
      }

      const response = this.createSuccessResponse(
        userProfile,
        'Profile retrieved successfully',
        'Perfil obtenido exitosamente',
        req
      );

      res.json(response);

    } catch (error) {
      const statusCode = error instanceof ApiError ? error.statusCode : 500;
      const response = this.createErrorResponse(error, req, statusCode);
      res.status(statusCode).json(response);
    }
  };

  public static updateProfile = async (req: Request & { user?: any }, res: Response): Promise<void> => {
    const userId = req.user?.id;
    const updateData = req.body;

    try {
      if (!userId) {
        throw new AuthenticationError(
          'User not authenticated',
          'Usuario no autenticado'
        );
      }

      const updatedProfile = await this.userService.updateUserProfile(userId, updateData);

      const response = this.createSuccessResponse(
        updatedProfile,
        'Profile updated successfully',
        'Perfil actualizado exitosamente',
        req
      );

      res.json(response);

    } catch (error) {
      const statusCode = error instanceof ApiError ? error.statusCode : 500;
      const response = this.createErrorResponse(error, req, statusCode);
      res.status(statusCode).json(response);
    }
  };

  public static getUserById = async (req: Request & { user?: any }, res: Response): Promise<void> => {
    const currentUserId = req.user?.id;
    const { id } = req.params;

    try {
      if (!currentUserId) {
        throw new AuthenticationError(
          'User not authenticated',
          'Usuario no autenticado'
        );
      }

      const user = await this.userService.getUserById(id);
      
      if (!user) {
        throw new NotFoundError('User');
      }

      // Don't return sensitive information to other users
      const sanitizedUser = this.userService.sanitizeUserData ? 
        this.userService.sanitizeUserData(user, currentUserId) : user;

      const response = this.createSuccessResponse(
        sanitizedUser,
        'User retrieved successfully',
        'Usuario obtenido exitosamente',
        req
      );

      res.json(response);

    } catch (error) {
      const statusCode = error instanceof ApiError ? error.statusCode : 500;
      const response = this.createErrorResponse(error, req, statusCode);
      res.status(statusCode).json(response);
    }
  };

  public static updatePreferences = async (req: Request & { user?: any }, res: Response): Promise<void> => {
    const userId = req.user?.id;
    const preferences = req.body;

    try {
      if (!userId) {
        throw new AuthenticationError(
          'User not authenticated',
          'Usuario no autenticado'
        );
      }

      const updatedPreferences = await this.userService.updateUserPreferences(userId, preferences);

      const response = this.createSuccessResponse(
        updatedPreferences,
        'Preferences updated successfully',
        'Preferencias actualizadas exitosamente',
        req
      );

      res.json(response);

    } catch (error) {
      const statusCode = error instanceof ApiError ? error.statusCode : 500;
      const response = this.createErrorResponse(error, req, statusCode);
      res.status(statusCode).json(response);
    }
  };

  public static discoverUsers = async (req: Request & { user?: any }, res: Response): Promise<void> => {
    const userId = req.user?.id;
    const { page = 1, limit = 10 } = req.query;

    try {
      if (!userId) {
        throw new AuthenticationError(
          'User not authenticated',
          'Usuario no autenticado'
        );
      }

      const pageNum = parseInt(page as string);
      const limitNum = parseInt(limit as string);
      
      const filters = {
        ageRange: {
          min: parseInt(req.query.minAge as string) || 18,
          max: parseInt(req.query.maxAge as string) || 100
        },
        gender: req.query.gender ? (req.query.gender as string).split(',') : undefined,
        maxDistance: parseInt(req.query.maxDistance as string) || 50,
        location: req.user?.profile ? {
          latitude: req.user.profile.latitude || 0,
          longitude: req.user.profile.longitude || 0
        } : undefined
      };

      const result = await this.userService.getUsersByFilters(
        filters,
        limitNum,
        (pageNum - 1) * limitNum
      );

      const response = {
        success: true,
        message: 'Potential matches retrieved',
        data: result.users,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total: result.total,
          totalPages: Math.ceil(result.total / limitNum),
          hasNext: pageNum * limitNum < result.total,
          hasPrev: pageNum > 1
        },
        accessibility: {
          screenReader: 'Coincidencias potenciales obtenidas'
        },
        metadata: {
          timestamp: new Date().toISOString(),
          version: process.env.API_VERSION || '1.0.0',
          requestId: req.headers['x-request-id'] as string || 'unknown'
        }
      };

      res.json(response);

    } catch (error) {
      const statusCode = error instanceof ApiError ? error.statusCode : 500;
      const response = this.createErrorResponse(error, req, statusCode);
      res.status(statusCode).json(response);
    }
  };

  public static searchUsers = async (req: Request & { user?: any }, res: Response): Promise<void> => {
    const userId = req.user?.id;
    const { q, page = 1, limit = 10 } = req.query;

    try {
      if (!userId) {
        throw new AuthenticationError(
          'User not authenticated',
          'Usuario no autenticado'
        );
      }

      const pageNum = parseInt(page as string);
      const limitNum = parseInt(limit as string);
      
      // Search users by name or bio
      const searchTerm = q as string;
      const result = await this.userService.searchUsers(
        searchTerm,
        limitNum,
        (pageNum - 1) * limitNum
      );

      const response = {
        success: true,
        message: 'Search results retrieved',
        data: result.users,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total: result.total,
          totalPages: Math.ceil(result.total / limitNum),
          hasNext: pageNum * limitNum < result.total,
          hasPrev: pageNum > 1
        },
        accessibility: {
          screenReader: 'Resultados de búsqueda obtenidos'
        },
        metadata: {
          timestamp: new Date().toISOString(),
          version: process.env.API_VERSION || '1.0.0',
          requestId: req.headers['x-request-id'] as string || 'unknown'
        }
      };

      res.json(response);

    } catch (error) {
      const statusCode = error instanceof ApiError ? error.statusCode : 500;
      const response = this.createErrorResponse(error, req, statusCode);
      res.status(statusCode).json(response);
    }
  };

  public static swipeUser = async (req: Request & { user?: any }, res: Response): Promise<void> => {
    const userId = req.user?.id;
    const { id: targetUserId } = req.params;
    const { action } = req.body;

    try {
      if (!userId) {
        throw new AuthenticationError(
          'User not authenticated',
          'Usuario no autenticado'
        );
      }

      if (userId === targetUserId) {
        throw new ValidationError(
          'Cannot swipe on yourself',
          'No puedes deslizarte sobre ti mismo',
          []
        );
      }

      const result = await this.matchService.processSwipe(userId, targetUserId, action);

      let message = 'Swipe recorded';
      let accessibilityMessage = 'Deslizamiento registrado';

      if (result.isMatch) {
        message = 'It\'s a match! 🎉';
        accessibilityMessage = '¡Es un match! 🎉';
      }

      const response = this.createSuccessResponse(
        result,
        message,
        accessibilityMessage,
        req
      );

      res.json(response);

    } catch (error) {
      const statusCode = error instanceof ApiError ? error.statusCode : 500;
      const response = this.createErrorResponse(error, req, statusCode);
      res.status(statusCode).json(response);
    }
  };
}
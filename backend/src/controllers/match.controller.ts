import { Request, Response } from 'express';
import { ApiResponse, AuthRequest } from '../types';

export class MatchController {
  public static getMatches = async (req: Request, res: Response): Promise<void> => {
    try {
      const authReq = req as AuthRequest;
      
      if (!authReq.user) {
        const response: ApiResponse = {
          success: false,
          message: 'User not authenticated',
          accessibility: {
            screenReader: 'Usuario no autenticado'
          }
        };
        res.status(401).json(response);
        return;
      }

      const matches = [
        {
          id: 'match-1',
          userId: 'user-2',
          name: 'Usuario Ejemplo',
          age: 25,
          gender: 'female',
          bio: 'Bio de ejemplo'
        },
        {
          id: 'match-2',
          userId: 'user-3',
          name: 'Otro Usuario',
          age: 28,
          gender: 'male',
          bio: 'Otra bio de ejemplo'
        }
      ];

      res.json({
        success: true,
        data: matches,
        accessibility: {
          screenReader: `${matches.length} perfiles encontrados`
        }
      });
    } catch (error) {
      const response: ApiResponse = {
        success: false,
        message: 'Failed to get matches',
        accessibility: {
          screenReader: 'Error al obtener coincidencias'
        }
      };
      res.status(500).json(response);
    }
  };

  public static likeProfile = async (req: Request, res: Response): Promise<void> => {
    try {
      const authReq = req as AuthRequest;
      const { profileId } = req.params;

      if (!authReq.user) {
        const response: ApiResponse = {
          success: false,
          message: 'User not authenticated',
          accessibility: {
            screenReader: 'Usuario no autenticado'
          }
        };
        res.status(401).json(response);
        return;
      }

      const match = {
        id: 'new-match-id',
        user1Id: authReq.user.id,
        user2Id: profileId,
        status: 'pending'
      };

      res.status(201).json({
        success: true,
        message: 'Profile liked successfully',
        data: match,
        accessibility: {
          screenReader: 'Perfil marcado como gustado'
        }
      });
    } catch (error) {
      const response: ApiResponse = {
        success: false,
        message: 'Failed to like profile',
        accessibility: {
          screenReader: 'Error al marcar perfil como gustado'
        }
      };
      res.status(500).json(response);
    }
  };

  public static rejectProfile = async (req: Request, res: Response): Promise<void> => {
    try {
      const authReq = req as AuthRequest;
      const { profileId } = req.params;

      if (!authReq.user) {
        const response: ApiResponse = {
          success: false,
          message: 'User not authenticated',
          accessibility: {
            screenReader: 'Usuario no autenticado'
          }
        };
        res.status(401).json(response);
        return;
      }

      res.json({
        success: true,
        message: 'Profile rejected successfully',
        accessibility: {
          screenReader: 'Perfil rechazado'
        }
      });
    } catch (error) {
      const response: ApiResponse = {
        success: false,
        message: 'Failed to reject profile',
        accessibility: {
          screenReader: 'Error al rechazar perfil'
        }
      };
      res.status(500).json(response);
    }
  };
}
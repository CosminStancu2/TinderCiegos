import { Request, Response, NextFunction } from 'express';
import { ApiResponse, AuthRequest, CreateMessageInput, MessageWithSender } from '../types';
import { prisma } from '../lib/prisma';
import { WebSocketService } from '../services/websocket.service';

export class MessageController {
  public static getMessages = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const authReq = req as AuthRequest;
      const { matchId } = req.params;
      const { page = '1', limit = '20' } = req.query;

      if (!authReq.user) {
        res.status(401).json({
          success: false,
          message: 'Usuario no autenticado',
          accessibility: { screenReader: 'Usuario no autenticado' }
        } as ApiResponse);
        return;
      }

      const pageNum = parseInt(page as string, 10);
      const limitNum = parseInt(limit as string, 10);
      const skip = (pageNum - 1) * limitNum;

      const match = await prisma.match.findFirst({
        where: {
          id: matchId,
          OR: [
            { user1Id: authReq.user.id },
            { user2Id: authReq.user.id }
          ]
        }
      });

      if (!match) {
        res.status(404).json({
          success: false,
          message: 'Conversación no encontrada',
          accessibility: { screenReader: 'Conversación no encontrada' }
        } as ApiResponse);
        return;
      }

      const [messages, total] = await Promise.all([
        prisma.message.findMany({
          where: { matchId },
          include: {
            sender: {
              select: {
                id: true,
                email: true,
                profile: {
                  select: {
                    id: true,
                    name: true,
                    age: true
                  }
                }
              }
            }
          },
          orderBy: { createdAt: 'desc' },
          skip,
          take: limitNum
        }),
        prisma.message.count({ where: { matchId } })
      ]);

      const totalPages = Math.ceil(total / limitNum);

      res.json({
        success: true,
        data: {
          messages: messages.reverse(),
          pagination: {
            page: pageNum,
            limit: limitNum,
            total,
            totalPages,
            hasNext: pageNum < totalPages,
            hasPrev: pageNum > 1
          }
        },
        accessibility: {
          screenReader: `${messages.length} mensajes cargados`
        }
      } as ApiResponse);
    } catch (error) {
      next(error);
    }
  };

  public static sendMessage = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const authReq = req as AuthRequest;
      const { matchId } = req.params;
      const { content, messageType = 'TEXT', voiceData } = req.body as CreateMessageInput;

      if (!authReq.user) {
        res.status(401).json({
          success: false,
          message: 'Usuario no autenticado',
          accessibility: { screenReader: 'Usuario no autenticado' }
        } as ApiResponse);
        return;
      }

      if (!content?.trim() && !voiceData) {
        res.status(400).json({
          success: false,
          message: 'El mensaje no puede estar vacío',
          accessibility: { screenReader: 'El mensaje no puede estar vacío' }
        } as ApiResponse);
        return;
      }

      const match = await prisma.match.findFirst({
        where: {
          id: matchId,
          status: 'MATCHED',
          OR: [
            { user1Id: authReq.user.id },
            { user2Id: authReq.user.id }
          ]
        }
      });

      if (!match) {
        res.status(404).json({
          success: false,
          message: 'Conversación no encontrada o no está active',
          accessibility: { screenReader: 'Conversación no encontrada' }
        } as ApiResponse);
        return;
      }

      const recipientId = match.user1Id === authReq.user.id ? match.user2Id : match.user1Id;

      const message = await prisma.message.create({
        data: {
          matchId,
          senderId: authReq.user.id,
          content: content || '',
          messageType: messageType as any,
          voiceData: voiceData ? Buffer.from(voiceData) : null
        },
        include: {
          sender: {
            select: {
              id: true,
              email: true,
              profile: {
                select: {
                  id: true,
                  name: true
                }
              }
            }
          }
        }
      });

      const wsService = WebSocketService.getInstance();
      if (wsService) {
        const io = wsService.getIO();
        if (io) {
          io.to(`user:${recipientId}`).emit('newMessage', {
            matchId,
            message
          });
          io.to(`match:${matchId}`).emit('messageSent', {
            matchId,
            message
          });
        }
      }

      res.status(201).json({
        success: true,
        data: { message },
        accessibility: {
          screenReader: 'Mensaje enviado'
        }
      } as ApiResponse);
    } catch (error) {
      next(error);
    }
  };

  public static markAsRead = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const authReq = req as AuthRequest;
      const { matchId } = req.params;

      if (!authReq.user) {
        res.status(401).json({
          success: false,
          message: 'Usuario no autenticado',
          accessibility: { screenReader: 'Usuario no autenticado' }
        } as ApiResponse);
        return;
      }

      await prisma.message.updateMany({
        where: {
          matchId,
          senderId: { not: authReq.user.id }
        },
        data: {
          // Add read status field if needed
        }
      });

      res.json({
        success: true,
        accessibility: {
          screenReader: 'Mensajes marcados como leídos'
        }
      } as ApiResponse);
    } catch (error) {
      next(error);
    }
  };

  public static deleteMessage = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const authReq = req as AuthRequest;
      const { messageId } = req.params;

      if (!authReq.user) {
        res.status(401).json({
          success: false,
          message: 'Usuario no autenticado',
          accessibility: { screenReader: 'Usuario no autenticado' }
        } as ApiResponse);
        return;
      }

      const message = await prisma.message.findFirst({
        where: {
          id: messageId,
          senderId: authReq.user.id
        }
      });

      if (!message) {
        res.status(404).json({
          success: false,
          message: 'Mensaje no encontrado',
          accessibility: { screenReader: 'Mensaje no encontrado' }
        } as ApiResponse);
        return;
      }

      await prisma.message.delete({
        where: { id: messageId }
      });

      res.json({
        success: true,
        accessibility: {
          screenReader: 'Mensaje eliminado'
        }
      } as ApiResponse);
    } catch (error) {
      next(error);
    }
  };

  public static getConversations = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const authReq = req as AuthRequest;

      if (!authReq.user) {
        res.status(401).json({
          success: false,
          message: 'Usuario no autenticado',
          accessibility: { screenReader: 'Usuario no autenticado' }
        } as ApiResponse);
        return;
      }

      const matches = await prisma.match.findMany({
        where: {
          status: 'MATCHED',
          OR: [
            { user1Id: authReq.user.id },
            { user2Id: authReq.user.id }
          ]
        },
        include: {
          messages: {
            orderBy: { createdAt: 'desc' },
            take: 1,
            include: {
              sender: {
                select: {
                  id: true,
                  profile: {
                    select: { name: true }
                  }
                }
              }
            }
          },
          user1: {
            select: {
              id: true,
              profile: {
                select: { name: true, age: true }
              }
            }
          },
          user2: {
            select: {
              id: true,
              profile: {
                select: { name: true, age: true }
              }
            }
          }
        }
      });

      const userId = authReq.user?.id;
      const conversations = matches.map(match => {
        const otherUser = userId === match.user1Id ? match.user2 : match.user1;
        const lastMessage = match.messages[0];
        
        return {
          matchId: match.id,
          otherUser: {
            id: otherUser.id,
            name: otherUser.profile?.name || 'Usuario',
            age: otherUser.profile?.age
          },
          lastMessage: lastMessage ? {
            id: lastMessage.id,
            content: lastMessage.content,
            messageType: lastMessage.messageType,
            senderId: lastMessage.senderId,
            createdAt: lastMessage.createdAt
          } : null,
          unreadCount: 0
        };
      });

      res.json({
        success: true,
        data: { conversations },
        accessibility: {
          screenReader: `${conversations.length} conversaciones`
        }
      } as ApiResponse);
    } catch (error) {
      next(error);
    }
  };
}

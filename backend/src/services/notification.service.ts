import { prisma } from '../lib/prisma';
import { WebSocketService } from './websocket.service';

export interface CreateNotificationInput {
  userId: string;
  type: 'MATCH' | 'MESSAGE' | 'LIKE' | 'SUPER_LIKE' | 'SYSTEM';
  title: string;
  message: string;
  data?: Record<string, any>;
}

export class NotificationService {
  private static instance: NotificationService;

  private constructor() {}

  public static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  public async createNotification(input: CreateNotificationInput): Promise<any> {
    const notification = await prisma.notification.create({
      data: {
        userId: input.userId,
        type: input.type,
        title: input.title,
        message: input.message
      }
    });

    this.sendRealTimeNotification(input.userId, notification);

    return notification;
  }

  public async getNotifications(userId: string, page = 1, limit = 20): Promise<{ notifications: any[]; total: number }> {
    const skip = (page - 1) * limit;

    const [notifications, total] = await Promise.all([
      prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit
      }),
      prisma.notification.count({ where: { userId } })
    ]);

    return { notifications, total };
  }

  public async markAsRead(notificationId: string, userId: string): Promise<void> {
    await prisma.notification.updateMany({
      where: {
        id: notificationId,
        userId
      },
      data: { isRead: true }
    });
  }

  public async markAllAsRead(userId: string): Promise<void> {
    await prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true }
    });
  }

  public async deleteNotification(notificationId: string, userId: string): Promise<void> {
    await prisma.notification.deleteMany({
      where: {
        id: notificationId,
        userId
      }
    });
  }

  public async getUnreadCount(userId: string): Promise<number> {
    return prisma.notification.count({
      where: { userId, isRead: false }
    });
  }

  private sendRealTimeNotification(userId: string, notification: any): void {
    try {
      const wsService = WebSocketService.getInstance();
      if (wsService) {
        const io = wsService.getIO();
        if (io) {
          io.to(`user:${userId}`).emit('notification', notification);
        }
      }
    } catch (error) {
      console.error('Failed to send real-time notification:', error);
    }
  }

  public async notifyNewMatch(userId: string, matchedUserName: string): Promise<void> {
    await this.createNotification({
      userId,
      type: 'MATCH',
      title: '¡Nuevo Match!',
      message: `¡Tienes un nuevo match con ${matchedUserName}!`,
      data: { matchedUserName }
    });
  }

  public async notifyNewMessage(userId: string, senderName: string, matchId: string): Promise<void> {
    await this.createNotification({
      userId,
      type: 'MESSAGE',
      title: 'Nuevo mensaje',
      message: `${senderName} te ha enviado un mensaje`,
      data: { matchId, senderName }
    });
  }

  public async notifyLike(userId: string, likerName: string): Promise<void> {
    await this.createNotification({
      userId,
      type: 'LIKE',
      title: 'Nuevo like',
      message: `${likerName} te ha dado like`,
      data: { likerName }
    });
  }

  public async notifySuperLike(userId: string, superLikerName: string): Promise<void> {
    await this.createNotification({
      userId,
      type: 'SUPER_LIKE',
      title: '¡Super Like!',
      message: `${superLikerName} te ha enviado un Super Like`,
      data: { superLikerName }
    });
  }

  public async notifySystem(userId: string, title: string, message: string): Promise<void> {
    await this.createNotification({
      userId,
      type: 'SYSTEM',
      title,
      message,
      data: {}
    });
  }
}

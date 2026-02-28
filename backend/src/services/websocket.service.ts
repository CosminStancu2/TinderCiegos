import { Server as SocketIOServer, Socket } from 'socket.io';
import { prisma } from '../lib/prisma';
import { AuthService } from './auth.service';
import { VoiceService } from './voice.service';

// Simple logger replacement
class Logger {
  constructor(private name: string) {}
  
  log(message: string) {
    console.log(`[${new Date().toISOString()}] [${this.name}] ${message}`);
  }
  
  error(message: string, error?: any) {
    console.error(`[${new Date().toISOString()}] [${this.name}] ERROR: ${message}`, error || '');
  }
}

interface AuthenticatedSocket extends Socket {
  userId?: string;
  user?: any;
}

export class WebSocketService {
  private static instance: WebSocketService;
  private io: SocketIOServer;
  private authService: AuthService;
  private voiceService: VoiceService;
  private logger: Logger;

  private constructor(io: SocketIOServer) {
    this.io = io;
    this.authService = AuthService.getInstance();
    this.voiceService = VoiceService.getInstance();
    this.logger = new Logger(WebSocketService.name);
    this.setupEventHandlers();
  }

  public static getInstance(io?: SocketIOServer): WebSocketService {
    if (!WebSocketService.instance && io) {
      WebSocketService.instance = new WebSocketService(io);
    }
    return WebSocketService.instance;
  }

  public getIO(): SocketIOServer {
    return this.io;
  }

  private setupEventHandlers(): void {
    this.io.use(this.authenticateSocket.bind(this));
    this.io.on('connection', this.handleConnection.bind(this));
  }

  private async authenticateSocket(socket: AuthenticatedSocket, next: (err?: Error) => void): Promise<void> {
    try {
      const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.replace('Bearer ', '');
      
      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = this.authService.verifyToken(token);
      const user = await prisma.user.findUnique({
        where: { id: decoded.sub },
        include: { profile: true }
      });

      if (!user) {
        return next(new Error('User not found'));
      }

      socket.userId = user.id;
      socket.user = user;
      next();
    } catch (error) {
      this.logger.error('Socket authentication failed:', error);
      next(new Error('Invalid authentication token'));
    }
  }

  private async handleConnection(socket: AuthenticatedSocket): Promise<void> {
    this.logger.log(`User ${socket.userId} connected via WebSocket`);
    
    // Join user to their personal room for notifications
    socket.join(`user-${socket.userId}`);

    // Setup event listeners for this socket
    this.setupSocketEvents(socket);

    // Send initial connection confirmation
    socket.emit('connected', {
      message: 'Conectado exitosamente',
      userId: socket.userId,
      timestamp: new Date().toISOString()
    });
  }

  private setupSocketEvents(socket: AuthenticatedSocket): void {
    // Voice chat events
    socket.on('join-voice-chat', this.handleJoinVoiceChat.bind(this, socket));
    socket.on('voice-data', this.handleVoiceData.bind(this, socket));
    socket.on('voice-chat-end', this.handleVoiceChatEnd.bind(this, socket));

    // Text chat events
    socket.on('join-match-chat', this.handleJoinMatchChat.bind(this, socket));
    socket.on('text-message', this.handleTextMessage.bind(this, socket));
    socket.on('typing-start', this.handleTypingStart.bind(this, socket));
    socket.on('typing-stop', this.handleTypingStop.bind(this, socket));

    // Match events
    socket.on('swipe-profile', this.handleSwipe.bind(this, socket));

    // Accessibility events
    socket.on('voice-command', this.handleVoiceCommand.bind(this, socket));
    socket.on('accessibility-toggle', this.handleAccessibilityToggle.bind(this, socket));

    // Disconnection
    socket.on('disconnect', this.handleDisconnection.bind(this, socket));
  }

  private async handleJoinVoiceChat(socket: AuthenticatedSocket, data: { matchId: string }): Promise<void> {
    try {
      const { matchId } = data;
      const roomName = `voice-chat-${matchId}`;

      // Verify user is part of this match
      const match = await prisma.match.findFirst({
        where: {
          id: matchId,
          OR: [
            { user1Id: socket.userId },
            { user2Id: socket.userId }
          ]
        }
      });

      if (!match) {
        socket.emit('error', { message: 'No tienes acceso a este chat de voz' });
        return;
      }

      socket.join(roomName);
      
      // Notify other user that someone joined voice chat
      socket.to(roomName).emit('voice-chat-user-joined', {
        userId: socket.userId,
        userName: socket.user.profile?.name || 'Usuario',
        timestamp: new Date().toISOString()
      });

      socket.emit('voice-chat-joined', {
        roomName,
        message: 'Te uniste al chat de voz',
        timestamp: new Date().toISOString()
      });

      this.logger.log(`User ${socket.userId} joined voice chat room ${roomName}`);
    } catch (error) {
      this.logger.error('Error joining voice chat:', error);
      socket.emit('error', { message: 'Error al unirse al chat de voz' });
    }
  }

  private async handleVoiceData(socket: AuthenticatedSocket, data: {
    roomName: string;
    audioBuffer: Buffer;
    timestamp: string;
  }): Promise<void> {
    try {
      const { roomName, audioBuffer } = data;

      // Process voice data using Google Cloud Speech-to-Text
      const transcription = await this.voiceService.speechToText(audioBuffer);

      // Broadcast transcribed text to other users in the room
      socket.to(roomName).emit('voice-transcription', {
        userId: socket.userId,
        userName: socket.user.profile?.name || 'Usuario',
        transcription,
        timestamp: new Date().toISOString()
      });

      // Also broadcast raw audio for real-time playback
      socket.to(roomName).emit('voice-audio', {
        userId: socket.userId,
        audioBuffer: audioBuffer.toString('base64'),
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      this.logger.error('Error processing voice data:', error);
      socket.emit('error', { message: 'Error procesando datos de voz' });
    }
  }

  private async handleVoiceChatEnd(socket: AuthenticatedSocket, data: { roomName: string }): Promise<void> {
    try {
      const { roomName } = data;
      
      socket.leave(roomName);
      
      // Notify other users
      socket.to(roomName).emit('voice-chat-user-left', {
        userId: socket.userId,
        message: `${socket.user.profile?.name} abandonó el chat de voz`,
        timestamp: new Date().toISOString()
      });

      this.logger.log(`User ${socket.userId} left voice chat room ${roomName}`);
    } catch (error) {
      this.logger.error('Error ending voice chat:', error);
    }
  }

  private async handleJoinMatchChat(socket: AuthenticatedSocket, data: { matchId: string }): Promise<void> {
    try {
      const { matchId } = data;
      const roomName = `match-chat-${matchId}`;

      // Verify user is part of this match
      const match = await prisma.match.findFirst({
        where: {
          id: matchId,
          OR: [
            { user1Id: socket.userId },
            { user2Id: socket.userId }
          ]
        }
      });

      if (!match) {
        socket.emit('error', { message: 'No tienes acceso a este chat' });
        return;
      }

      socket.join(roomName);

      // Send recent messages
      const messages = await prisma.message.findMany({
        where: { matchId },
        include: {
          sender: {
            select: {
              id: true,
              profile: {
                select: {
                  name: true
                }
              }
            }
          }
        },
        orderBy: { createdAt: 'asc' },
        take: 50
      });

      socket.emit('chat-history', {
        matchId,
        messages: messages.map(msg => ({
          id: msg.id,
          content: msg.content,
          messageType: msg.messageType,
          senderId: msg.senderId,
          senderName: msg.sender.profile?.name || 'Usuario',
          createdAt: msg.createdAt
        }))
      });

      socket.emit('match-chat-joined', {
        roomName,
        message: 'Te uniste al chat',
        timestamp: new Date().toISOString()
      });

      this.logger.log(`User ${socket.userId} joined match chat room ${roomName}`);
    } catch (error) {
      this.logger.error('Error joining match chat:', error);
      socket.emit('error', { message: 'Error al unirse al chat' });
    }
  }

  private async handleTextMessage(socket: AuthenticatedSocket, data: {
    matchId: string;
    content: string;
  }): Promise<void> {
    try {
      const { matchId, content } = data;
      const roomName = `match-chat-${matchId}`;

      // Save message to database
      const message = await prisma.message.create({
        data: {
          matchId,
          senderId: socket.userId!,
          content,
          messageType: 'TEXT'
        }
      });

      // Get sender info separately
      const senderInfo = await prisma.user.findUnique({
        where: { id: socket.userId! },
        include: {
          profile: {
            select: {
              name: true
            }
          }
        }
      });

      // Broadcast message to room
      this.io.to(roomName).emit('new-message', {
        id: message.id,
        content: message.content,
        messageType: message.messageType,
        senderId: message.senderId,
        senderName: senderInfo?.profile?.name || 'Usuario',
        createdAt: message.createdAt
      });

      this.logger.log(`New text message in match ${matchId} from user ${socket.userId}`);
    } catch (error) {
      this.logger.error('Error sending text message:', error);
      socket.emit('error', { message: 'Error enviando mensaje' });
    }
  }

  private handleTypingStart(socket: AuthenticatedSocket, data: { matchId: string }): void {
    const { matchId } = data;
    const roomName = `match-chat-${matchId}`;
    
    socket.to(roomName).emit('user-typing', {
      userId: socket.userId,
      userName: socket.user.profile?.name || 'Usuario',
      isTyping: true
    });
  }

  private handleTypingStop(socket: AuthenticatedSocket, data: { matchId: string }): void {
    const { matchId } = data;
    const roomName = `match-chat-${matchId}`;
    
    socket.to(roomName).emit('user-typing', {
      userId: socket.userId,
      userName: socket.user.profile?.name || 'Usuario',
      isTyping: false
    });
  }

  private async handleSwipe(socket: AuthenticatedSocket, data: {
    targetUserId: string;
    action: 'like' | 'pass';
  }): Promise<void> {
    try {
      const { targetUserId, action } = data;

      // Process swipe through match service
      // This would integrate with your existing match service
      
      if (action === 'like') {
        // Check if it's a match
        const existingSwipe = await prisma.match.findFirst({
          where: {
            user1Id: targetUserId,
            user2Id: socket.userId,
            status: 'MATCHED'
          }
        });

        if (existingSwipe) {
          // It's a match! Notify both users
          const room1 = `user-${socket.userId}`;
          const room2 = `user-${targetUserId}`;

          this.io.to(room1).emit('new-match', {
            matchId: existingSwipe.id,
            userId: targetUserId,
            message: '¡Es un match!',
            timestamp: new Date().toISOString()
          });

          this.io.to(room2).emit('new-match', {
            matchId: existingSwipe.id,
            userId: socket.userId,
            message: '¡Es un match!',
            timestamp: new Date().toISOString()
          });
        }
      }

    } catch (error) {
      this.logger.error('Error processing swipe:', error);
      socket.emit('error', { message: 'Error procesando swipe' });
    }
  }

  private async handleVoiceCommand(socket: AuthenticatedSocket, data: {
    audioBuffer: Buffer;
  }): Promise<void> {
    try {
      const { audioBuffer } = data;

      // Process voice command
      const command = await this.voiceService.processVoiceCommand(audioBuffer);

      // Execute command and send response
      socket.emit('voice-command-response', {
        command: command.command,
        confidence: command.confidence,
        executed: true,
        timestamp: new Date().toISOString()
      });

      this.logger.log(`Voice command processed: ${command.command} (confidence: ${command.confidence})`);
    } catch (error) {
      this.logger.error('Error processing voice command:', error);
      socket.emit('error', { message: 'Error procesando comando de voz' });
    }
  }

  private handleAccessibilityToggle(socket: AuthenticatedSocket, data: {
    feature: string;
    enabled: boolean;
  }): void {
    // Handle accessibility feature toggles
    this.logger.log(`User ${socket.userId} toggled accessibility feature ${data.feature}: ${data.enabled}`);
    
    // Store preference in user profile or database
    socket.emit('accessibility-updated', {
      feature: data.feature,
      enabled: data.enabled,
      timestamp: new Date().toISOString()
    });
  }

  private handleDisconnection(socket: AuthenticatedSocket): void {
    this.logger.log(`User ${socket.userId} disconnected from WebSocket`);
  }

  // Public methods for external services
  public sendNotificationToUser(userId: string, notification: any): void {
    this.io.to(`user-${userId}`).emit('notification', {
      ...notification,
      timestamp: new Date().toISOString()
    });
  }

  public broadcastToAll(event: string, data: any): void {
    this.io.emit(event, {
      ...data,
      timestamp: new Date().toISOString()
    });
  }
}
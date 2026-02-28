import { Injectable, OnDestroy } from '@angular/core';
import { BehaviorSubject, Observable, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { AccessibilityService } from './accessibility.service';
import { VoiceInterfaceService } from './voice-interface.service';

export interface Message {
  id: number;
  match_id: number;
  sender_id: number;
  content: string;
  message_type: 'text' | 'voice' | 'image';
  media_url?: string;
  duration?: number;
  is_read: boolean;
  created_at: string;
}

export interface Conversation {
  id: number;
  match_id: number;
  other_user: {
    id: number;
    name: string;
    photo?: string;
    is_online?: boolean;
    last_seen?: string;
  };
  last_message?: Message;
  unread_count: number;
  updated_at: string;
}

export interface ChatResponse {
  success: boolean;
  data?: {
    messages?: Message[];
    conversations?: Conversation[];
    conversation?: Conversation;
  };
  message?: string;
}

export interface SendMessageData {
  matchId: number;
  content?: string;
  messageType?: 'text' | 'voice' | 'image';
  mediaUrl?: string;
  duration?: number;
}

@Injectable({
  providedIn: 'root'
})
export class ChatService implements OnDestroy {
  private apiBase = 'http://localhost:3000/api';
  private wsBase = 'http://localhost:3000';
  private conversationsSubject = new BehaviorSubject<Conversation[]>([]);
  private currentMessagesSubject = new BehaviorSubject<Message[]>([]);
  private activeConversationSubject = new BehaviorSubject<Conversation | null>(null);
  private isConnectedSubject = new BehaviorSubject<boolean>(false);
  private destroy$ = new Subject<void>();
  private socket: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;

  constructor(
    private accessibilityService: AccessibilityService,
    private voiceInterfaceService: VoiceInterfaceService
  ) {}

  get conversations(): Observable<Conversation[]> {
    return this.conversationsSubject.asObservable();
  }

  get messages(): Observable<Message[]> {
    return this.currentMessagesSubject.asObservable();
  }

  get activeConversation(): Observable<Conversation | null> {
    return this.activeConversationSubject.asObservable();
  }

  get isConnected(): Observable<boolean> {
    return this.isConnectedSubject.asObservable();
  }

  connect(matchId: number): void {
    const tokens = this.getTokens();
    if (!tokens?.accessToken) return;

    this.disconnect();

    this.socket = new WebSocket(`${this.wsBase}/ws/chat/${matchId}?token=${tokens.accessToken}`);

    this.socket.onopen = () => {
      this.isConnectedSubject.next(true);
      this.reconnectAttempts = 0;
      this.announceToScreenReader('Conectado al chat de voz');
    };

    this.socket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      this.handleWebSocketMessage(data);
    };

    this.socket.onclose = () => {
      this.isConnectedSubject.next(false);
      this.handleReconnect(matchId);
    };

    this.socket.onerror = (error) => {
      console.error('WebSocket error:', error);
      this.announceToScreenReader('Error de conexión en el chat');
    };
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
  }

  async getConversations(): Promise<ChatResponse> {
    try {
      const tokens = this.getTokens();
      const response = await fetch(`${this.apiBase}/chat/conversations`, {
        headers: {
          'Authorization': `Bearer ${tokens?.accessToken || ''}`,
          'Content-Type': 'application/json'
        }
      });

      const result = await response.json();
      
      if (result.success && result.data?.conversations) {
        this.conversationsSubject.next(result.data.conversations);
      }
      
      return result;
    } catch (error) {
      this.announceToScreenReader('Error al cargar conversaciones');
      return {
        success: false,
        message: 'Error de conexión'
      };
    }
  }

  async getMessages(matchId: number, page: number = 1, limit: number = 50): Promise<ChatResponse> {
    try {
      const tokens = this.getTokens();
      const response = await fetch(`${this.apiBase}/chat/${matchId}/messages?page=${page}&limit=${limit}`, {
        headers: {
          'Authorization': `Bearer ${tokens?.accessToken || ''}`,
          'Content-Type': 'application/json'
        }
      });

      const result = await response.json();
      
      if (result.success && result.data?.messages) {
        this.currentMessagesSubject.next(result.data.messages);
      }
      
      return result;
    } catch (error) {
      this.announceToScreenReader('Error al cargar mensajes');
      return {
        success: false,
        message: 'Error de conexión'
      };
    }
  }

  async sendMessage(data: SendMessageData): Promise<{ success: boolean; data?: { message: Message }; message?: string }> {
    try {
      const tokens = this.getTokens();
      
      if (this.socket?.readyState === WebSocket.OPEN) {
        this.socket.send(JSON.stringify({
          type: 'message',
          content: data.content,
          messageType: data.messageType || 'text',
          mediaUrl: data.mediaUrl,
          duration: data.duration
        }));
        
        return { success: true };
      }

      const response = await fetch(`${this.apiBase}/chat/${data.matchId}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${tokens?.accessToken || ''}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          content: data.content,
          messageType: data.messageType || 'text',
          mediaUrl: data.mediaUrl,
          duration: data.duration
        })
      });

      const result = await response.json();
      
      if (result.success) {
        const currentMessages = this.currentMessagesSubject.value;
        this.currentMessagesSubject.next([...currentMessages, result.data.message]);
        this.announceToScreenReader('Mensaje enviado');
      }
      
      return result;
    } catch (error) {
      this.announceToScreenReader('Error al enviar mensaje');
      return {
        success: false,
        message: 'Error de conexión'
      };
    }
  }

  async markAsRead(matchId: number, messageId: number): Promise<void> {
    try {
      const tokens = this.getTokens();
      await fetch(`${this.apiBase}/chat/${matchId}/messages/${messageId}/read`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${tokens?.accessToken || ''}`,
          'Content-Type': 'application/json'
        }
      });
    } catch (error) {
      console.error('Error marking message as read:', error);
    }
  }

  async deleteMessage(matchId: number, messageId: number): Promise<{ success: boolean; message?: string }> {
    try {
      const tokens = this.getTokens();
      const response = await fetch(`${this.apiBase}/chat/${matchId}/messages/${messageId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${tokens?.accessToken || ''}`,
          'Content-Type': 'application/json'
        }
      });

      const result = await response.json();
      
      if (result.success) {
        const currentMessages = this.currentMessagesSubject.value;
        this.currentMessagesSubject.next(currentMessages.filter(m => m.id !== messageId));
        this.announceToScreenReader('Mensaje eliminado');
      }
      
      return result;
    } catch (error) {
      this.announceToScreenReader('Error al eliminar mensaje');
      return {
        success: false,
        message: 'Error de conexión'
      };
    }
  }

  async uploadVoiceMessage(matchId: number, audioBlob: Blob): Promise<{ success: boolean; data?: { message: Message }; message?: string }> {
    try {
      const tokens = this.getTokens();
      const formData = new FormData();
      formData.append('voice', audioBlob, 'voice-message.webm');

      const response = await fetch(`${this.apiBase}/chat/${matchId}/voice`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${tokens?.accessToken || ''}`
        },
        body: formData
      });

      const result = await response.json();
      
      if (result.success) {
        const currentMessages = this.currentMessagesSubject.value;
        this.currentMessagesSubject.next([...currentMessages, result.data.message]);
        this.announceToScreenReader('Mensaje de voz enviado');
      }
      
      return result;
    } catch (error) {
      this.announceToScreenReader('Error al enviar mensaje de voz');
      return {
        success: false,
        message: 'Error de conexión'
      };
    }
  }

  setActiveConversation(conversation: Conversation): void {
    this.activeConversationSubject.next(conversation);
    this.getMessages(conversation.match_id);
    this.connect(conversation.match_id);
  }

  private handleWebSocketMessage(data: any): void {
    switch (data.type) {
      case 'new_message':
        const currentMessages = this.currentMessagesSubject.value;
        this.currentMessagesSubject.next([...currentMessages, data.message]);
        this.announceNewMessage(data.message);
        break;
      case 'typing':
        this.announceToScreenReader(`${data.userName} está escribiendo`);
        break;
      case 'user_joined':
        this.announceToScreenReader(`${data.userName} se ha unido`);
        break;
      case 'user_left':
        this.announceToScreenReader(`${data.userName} ha salido`);
        break;
    }
  }

  private announceNewMessage(message: Message): void {
    if (message.message_type === 'voice') {
      this.announceToScreenReader('Nuevo mensaje de voz recibido');
    } else {
      const preview = message.content.substring(0, 50);
      this.announceToScreenReader(`Nuevo mensaje: ${preview}...`);
    }
  }

  private handleReconnect(matchId: number): void {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      setTimeout(() => {
        this.connect(matchId);
      }, 1000 * this.reconnectAttempts);
    }
  }

  ngOnDestroy(): void {
    this.disconnect();
    this.destroy$.next();
    this.destroy$.complete();
  }

  private getTokens(): { accessToken?: string; refreshToken?: string } | null {
    try {
      const stored = localStorage.getItem('tinderciegos_tokens');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  }

  private announceToScreenReader(message: string): void {
    this.accessibilityService.announce(message);
  }
}

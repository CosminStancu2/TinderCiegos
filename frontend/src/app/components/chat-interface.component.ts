import { Component, Input, Output, EventEmitter, ChangeDetectorRef, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { VoiceInterfaceService } from '../services/voice-interface.service';
import { AccessibilityService } from '../services/accessibility.service';

@Component({
  selector: 'app-chat-interface',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './chat-interface.html',
  styleUrls: ['./chat-interface.scss']
})
export class ChatInterfaceComponent implements OnInit {
  @Input() matchId: number = 0;
  @Input() matchName: string = '';
  @Output() closeChat = new EventEmitter<void>();

  // Message State
  messages: any[] = [];
  newMessage: string = '';
  isRecording = false;
  isSending = false;
  
  // UI State
  showVoiceControls = true;
  isVoiceMode = true;
  toggleVoiceHelp = false;
  showQuickReplies = false;
  unreadCount = 0;
  isDictating = false;
  private speechRecognition: any = null;
  
  // Quick Reply Templates
  quickReplies = [
    'Hola 👋',
    '¿Cómo estás?',
    'Me gustas mucho',
    '¿Quieres hablar por teléfono?',
    'Sí, me gustaría conocerte',
    'Estoy interesado/a en ti',
    'Buena noche',
    'Buen día'
  ];
  
  // Accessibility
  screenReaderAnnouncements: string[] = [];

  private demoMessages = [
    {
      id: 1,
      match_id: 1,
      sender_id: 2,
      content: '¡Hola! Vi tu perfil y me encantó. ¿Cómo estás?',
      created_at: new Date(Date.now() - 3600000).toISOString(),
      is_read: true,
      message_type: 'text'
    },
    {
      id: 2,
      match_id: 1,
      sender_id: 1,
      content: '¡Hola! Gracias, estoy bien. Tu perfil también me pareció interesante.',
      created_at: new Date(Date.now() - 3000000).toISOString(),
      is_read: true,
      message_type: 'text'
    },
    {
      id: 3,
      match_id: 1,
      sender_id: 2,
      content: 'Me encantaría conocerte mejor. ¿Te gustaría hablar más?',
      created_at: new Date(Date.now() - 1800000).toISOString(),
      is_read: true,
      message_type: 'text'
    }
  ];

  constructor(
    private voiceInterfaceService: VoiceInterfaceService,
    private accessibilityService: AccessibilityService,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      if (params['matchId']) {
        this.matchId = +params['matchId'];
      }
      this.loadMessages();
      this.setupVoiceControls();
      this.announceToScreenReader(`Chat iniciado con ${this.matchName || 'tu match'}`);
    });
  }

  ngOnDestroy(): void {
    this.voiceInterfaceService.cleanup();
  }

  // Load messages
  async loadMessages(): Promise<void> {
    const chatKey = this.matchId ? `tinderciegos_chat_${this.matchId}` : 'tinderciegos_chat_demo';
    
    const saved = localStorage.getItem(chatKey);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.length > 0) {
          this.messages = parsed;
          this.markMessagesAsRead();
          this.announceMessagesCount();
          this.cdr.detectChanges();
          return;
        }
      } catch {}
    }

    this.messages = this.demoMessages;
    this.markMessagesAsRead();
    this.announceMessagesCount();
    this.cdr.detectChanges();
  }

  // LocalStorage methods
  private loadFromLocalStorage(): void {
    const saved = localStorage.getItem(`tinderciegos_chat_${this.matchId}`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.length > 0) {
          this.messages = parsed;
        }
      } catch {}
    }
  }

  private saveToLocalStorage(): void {
    const chatKey = this.matchId ? `tinderciegos_chat_${this.matchId}` : 'tinderciegos_chat_demo';
    localStorage.setItem(chatKey, JSON.stringify(this.messages));
  }

  // Toggle quick replies
  toggleQuickReplies(): void {
    this.showQuickReplies = !this.showQuickReplies;
    this.announceToScreenReader(this.showQuickReplies ? 'Respuestas rápidas mostradas' : 'Respuestas rápidas ocultas');
  }

  // Send quick reply
  async sendQuickReply(reply: string): Promise<void> {
    this.newMessage = reply;
    this.announceToScreenReader(`Enviando: ${reply}`);
    await this.sendTextMessage();
    this.showQuickReplies = false;
  }

  // Start speech-to-text dictation
  startDictation(): void {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      this.announceToScreenReader('Tu navegador no soporta reconocimiento de voz. Usa Chrome o Edge.');
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    this.speechRecognition = new SpeechRecognition();
    
    this.speechRecognition.lang = 'es-ES';
    this.speechRecognition.continuous = true;
    this.speechRecognition.interimResults = true;

    this.isDictating = true;
    this.announceToScreenReader('Dictando. Habla ahora, decir "detener" para terminar.');

    this.speechRecognition.onresult = (event: any) => {
      let interimTranscript = '';
      let finalTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript + ' ';
        } else {
          interimTranscript += transcript;
        }
      }

      if (finalTranscript) {
        this.newMessage += finalTranscript;
      }
      this.cdr.detectChanges();
    };

    this.speechRecognition.onerror = (event: any) => {
      this.announceToScreenReader('Error en reconocimiento de voz');
      this.isDictating = false;
      this.cdr.detectChanges();
    };

    this.speechRecognition.onend = () => {
      this.isDictating = false;
      if (this.newMessage) {
        this.announceToScreenReader(`Texto dictado: ${this.newMessage}`);
      }
      this.cdr.detectChanges();
    };

    this.speechRecognition.start();
  }

  // Stop dictation and send message
  async stopDictation(): Promise<void> {
    if (this.speechRecognition) {
      this.speechRecognition.stop();
      this.isDictating = false;
      
      if (this.newMessage.trim()) {
        const messageToSend = this.newMessage.trim();
        this.announceToScreenReader(`Enviando: ${messageToSend}`);
        
        // Send the message
        await this.sendTextMessage();
        
        // Optionally play back the sent message
        setTimeout(() => {
          this.voiceInterfaceService.speak(`Mensaje enviado: ${messageToSend}`);
        }, 500);
      } else {
        this.announceToScreenReader('Dictado detenido. No hay texto para enviar.');
      }
      
      this.cdr.detectChanges();
    }
  }

  // Toggle dictation
  async toggleDictation(): Promise<void> {
    if (this.isDictating) {
      await this.stopDictation();
    } else {
      this.startDictation();
    }
  }

  // Send text message
  async sendTextMessage(): Promise<void> {
    if (!this.newMessage.trim()) return;

    this.isSending = true;
    const messageContent = this.newMessage;
    this.newMessage = '';

    const newMessage = {
      id: Date.now(),
      match_id: this.matchId,
      sender_id: 1,
      content: messageContent,
      created_at: new Date().toISOString(),
      is_read: true,
      message_type: 'text'
    };

    this.messages.push(newMessage);
    this.saveToLocalStorage();
    this.announceToScreenReader(`Mensaje enviado: ${messageContent}`);
    this.cdr.detectChanges();

    // Simulate match response
    this.simulateMatchResponse();

    this.isSending = false;
  }

  // Simulate match response
  private simulateMatchResponse(): void {
    const responses = [
      '¡Hola! Me alegra saber de ti 😊',
      '¡Qué bueno escucharte! ¿Cómo estás?',
      'Me gusta mucho hablar contigo',
      '¿Te gustaría que nos viéramos pronto?',
      '¡Eso suena genial!',
      '¿Qué planes tienes para hoy?',
      'Me encanta tu forma de ser',
      'Eres muy interesante 😊'
    ];

    setTimeout(() => {
      const randomResponse = responses[Math.floor(Math.random() * responses.length)];
      
      const matchMessage = {
        id: Date.now(),
        match_id: this.matchId,
        sender_id: 2,
        content: randomResponse,
        created_at: new Date().toISOString(),
        is_read: false,
        message_type: 'text'
      };

      this.messages.push(matchMessage);
      this.saveToLocalStorage();
      this.announceToScreenReader(`Nuevo mensaje: ${randomResponse}`);
      this.cdr.detectChanges();
    }, 2000);
  }

  // Start voice message recording
  async startVoiceRecording(): Promise<void> {
    if (this.isRecording) return;

    try {
      this.isRecording = true;
      this.announceToScreenReader('Grabando mensaje de voz');

      const voiceBlob = await this.voiceInterfaceService.recordVoiceProfile(60); // Max 60 seconds
      
      if (voiceBlob) {
        await this.sendVoiceMessage(voiceBlob);
      } else {
        this.announceToScreenReader('Error grabando voz. Intenta de nuevo.');
      }
    } catch (error) {
      this.handleError('Error grabando mensaje de voz');
    } finally {
      this.isRecording = false;
    }
  }

  // Send voice message
  async sendVoiceMessage(audioBlob: Blob): Promise<void> {
    this.isSending = true;

    try {
      const formData = new FormData();
      formData.append('voice', audioBlob, 'voice-message.webm');
      formData.append('matchId', this.matchId.toString());

      const response = await fetch('/api/chat/send-voice', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.getAuthToken()}`
        },
        body: formData
      });

      if (response.ok) {
        const result = await response.json();
        this.messages.push(result.data);
        this.announceToScreenReader('Mensaje de voz enviado');
      } else {
        this.handleError('Error enviando mensaje de voz');
      }
    } catch (error) {
      this.handleError('Error enviando mensaje de voz');
    } finally {
      this.isSending = false;
    }
  }

  // Play voice message
  async playVoiceMessage(message: any): Promise<void> {
    if (!message.voice_url) return;

    try {
      this.announceToScreenReader('Reproduciendo mensaje de voz');
      await this.voiceInterfaceService.playAudio(message.voice_url);
    } catch (error) {
      this.handleError('Error reproduciendo mensaje de voz');
    }
  }

  // Convert text to speech (using browser TTS)
  async convertTextToSpeech(message: any): Promise<void> {
    try {
      const text = message.content || '';
      if (!text) return;
      
      this.announceToScreenReader('Reproduciendo mensaje');
      this.voiceInterfaceService.speak(text);
    } catch (error) {
      console.warn('Error reproduciendo mensaje:', error);
    }
  }

  // Mark messages as read
  async markMessagesAsRead(): Promise<void> {
    this.messages.forEach(msg => {
      if (msg.sender_id !== 1) {
        msg.is_read = true;
      }
    });
  }

  // Delete message
  async deleteMessage(messageId: number): Promise<void> {
    try {
      const response = await fetch(`/api/chat/message/${messageId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${this.getAuthToken()}`
        }
      });

      if (response.ok) {
        this.messages = this.messages.filter(msg => msg.id !== messageId);
        this.announceToScreenReader('Mensaje eliminado');
      }
    } catch (error) {
      this.handleError('Error eliminando mensaje');
    }
  }

  // Toggle voice mode
  toggleVoiceMode(): void {
    this.isVoiceMode = !this.isVoiceMode;
    this.announceToScreenReader(`Modo ${this.isVoiceMode ? 'voz' : 'texto'} activado`);
  }

  // Close chat
  close(): void {
    this.closeChat.emit();
    this.announceToScreenReader('Chat cerrado');
  }

  // Setup voice controls
  private setupVoiceControls(): void {
    // Listen for voice commands
    this.voiceInterfaceService.commandRecognized.subscribe(command => {
      this.handleVoiceCommand(command);
    });
  }

  // Handle voice commands
  private handleVoiceCommand(command: any): void {
    switch (command.action) {
      case 'sendMessage':
        if (this.newMessage.trim()) {
          this.sendTextMessage();
        } else {
          this.announceToScreenReader('No hay mensaje para enviar');
        }
        break;
      
      case 'voiceMessage':
        this.startVoiceRecording();
        break;
      
      case 'readMessages':
        this.readUnreadMessages();
        break;
      
      case 'toggleMode':
        this.toggleVoiceMode();
        break;
      
      case 'closeChat':
        this.close();
        break;
      
      case 'deleteLast':
        if (this.messages.length > 0) {
          const lastMessage = this.messages[this.messages.length - 1];
          if (lastMessage.sender_id === this.getCurrentUserId()) {
            this.deleteMessage(lastMessage.id);
          }
        }
        break;
    }
  }

  // Read unread messages
  private readUnreadMessages(): void {
    const unreadMessages = this.messages.filter(msg => !msg.is_read && msg.sender_id !== this.getCurrentUserId());
    
    if (unreadMessages.length === 0) {
      this.announceToScreenReader('No hay mensajes nuevos');
      return;
    }

    unreadMessages.forEach((message, index) => {
      setTimeout(() => {
        const content = message.transcription || message.content || 'Mensaje de voz';
        this.announceToScreenReader(`Mensaje ${index + 1}: ${content}`);
      }, index * 3000);
    });
  }

  // Get current user ID (simplified)
  private getCurrentUserId(): number {
    // This should come from authentication service
    return 1; // Placeholder
  }

  // Get auth token
  private getAuthToken(): string {
    // This should come from authentication service
    return localStorage.getItem('authToken') || '';
  }

  // Announce message count
  private announceMessagesCount(): void {
    const messageCount = this.messages.length;
    const unreadCount = this.messages.filter(msg => !msg.is_read).length;
    
    let announcement = `${messageCount} mensajes cargados`;
    if (unreadCount > 0) {
      announcement += `, ${unreadCount} sin leer`;
    }
    
    this.announceToScreenReader(announcement);
  }

  // Announce to screen reader
  private announceToScreenReader(message: string): void {
    this.accessibilityService.announce(message);
    this.screenReaderAnnouncements.push(message);
    
    // Keep only last 10 announcements
    if (this.screenReaderAnnouncements.length > 10) {
      this.screenReaderAnnouncements.shift();
    }
  }

  // Handle errors
  private handleError(error: string): void {
    console.warn(error);
  }

  // Message status helpers
  isOwnMessage(message: any): boolean {
    return message.sender_id === this.getCurrentUserId();
  }

  isVoiceMessage(message: any): boolean {
    return message.message_type === 'voice';
  }

  isUnread(message: any): boolean {
    return !message.is_read && !this.isOwnMessage(message);
  }

  // Format message time
  formatMessageTime(timestamp: string): string {
    const date = new Date(timestamp);
    const now = new Date();
    const hoursDiff = (now.getTime() - date.getTime()) / (1000 * 60 * 60);

    if (hoursDiff < 1) {
      const minutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
      return `hace ${minutes} minuto${minutes !== 1 ? 's' : ''}`;
    } else if (hoursDiff < 24) {
      return `hace ${Math.floor(hoursDiff)} hora${hoursDiff >= 2 ? 's' : ''}`;
    } else {
      return date.toLocaleDateString('es-ES', { 
        day: 'numeric', 
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      });
    }
  }

  // Voice control status
  getVoiceControlStatus(): string {
    if (this.isRecording) return 'grabando';
    if (this.isSending) return 'enviando';
    return 'activo';
  }

  // Input placeholder
  getInputPlaceholder(): string {
    if (this.isVoiceMode) {
      return 'Escribe o usa el micrófono para enviar mensaje...';
    }
    return 'Escribe tu mensaje...';
  }

  // Track by functions for ngFor
  trackByMessageId(index: number, message: any): number {
    return message.id || index;
  }

  trackByAnnouncement(index: number, announcement: string): number {
    return announcement ? announcement.length : index;
  }

  // Get message label for accessibility
  getMessageLabel(message: any): string {
    const sender = this.isOwnMessage(message) ? 'Tú' : message.sender_name || 'Otro usuario';
    const time = this.formatMessageTime(message.timestamp);
    const content = message.transcription || message.content || 'Mensaje de voz';
    return `Mensaje de ${sender}, ${time}: ${content}`;
  }
}
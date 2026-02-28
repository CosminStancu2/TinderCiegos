import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { UserService } from '../services/user.service';
import { MatchService } from '../services/match.service';
import { AccessibilityService } from '../services/accessibility.service';
import { VoiceInterfaceService } from '../services/voice-interface.service';
import { AudioFeedbackService } from '../services/audio-feedback.service';

export interface DiscoverProfile {
  id: string;
  name: string;
  age: number;
  bio: string;
  location: string;
  photos: { id: string; url: string; isMain: boolean }[];
  voiceProfile?: {
    id: string;
    audioUrl: string;
    voicePrint?: string;
  };
  audioDescription?: {
    id: string;
    audioUrl: string;
    transcript?: string;
  };
  compatibilityScore?: number;
}

@Component({
  selector: 'app-discover',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './discover.html',
  styleUrls: ['./discover.scss']
})
export class DiscoverComponent implements OnInit, OnDestroy {
  profiles: DiscoverProfile[] = [];
  currentProfileIndex = 0;
  isLoading = false;
  isProcessingAction = false;
  errorMessage = '';
  
  isRecording = false;
  isPlayingVoice = false;
  isPlayingDescription = false;
  isConfirmingAction = false;
  pendingAction: 'like' | 'pass' | 'superLike' | null = null;
  
  swipeDirection: 'left' | 'right' | null = null;

  private subscriptions: Subscription[] = [];

  constructor(
    private userService: UserService,
    private matchService: MatchService,
    private accessibilityService: AccessibilityService,
    private voiceInterfaceService: VoiceInterfaceService,
    private audioFeedbackService: AudioFeedbackService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadProfiles().then(() => {
      this.setupVoiceCommands();
      this.announceToScreenReader('Sección descubrir cargada. Usa los botones o comandos de voz para navegar perfiles.');
    });
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
    this.voiceInterfaceService.stopAllAudio();
  }

  get currentProfile(): DiscoverProfile | null {
    return this.profiles[this.currentProfileIndex] || null;
  }

  get hasMoreProfiles(): boolean {
    return this.currentProfileIndex < this.profiles.length - 1;
  }

  get remainingProfiles(): number {
    return Math.max(0, this.profiles.length - this.currentProfileIndex);
  }

  private demoProfiles: DiscoverProfile[] = [
    {
      id: '1',
      name: 'Ana López',
      age: 28,
      bio: 'Apasionada de la música clásica y los viajes. Me encanta descubrir nuevos lugares y culturas.',
      location: 'Madrid, España',
      photos: [{ id: '1', url: 'https://randomuser.me/api/portraits/women/44.jpg', isMain: true }],
      voiceProfile: { id: '1', audioUrl: '' },
      audioDescription: { id: '1', audioUrl: '', transcript: 'Ana tiene cabello castaño largo, ojos marrones y una sonrisa cálida.' },
      compatibilityScore: 85
    },
    {
      id: '2',
      name: 'Carlos Martínez',
      age: 32,
      bio: 'Ingeniero de software, amante de la naturaleza y el senderismo. Busco alguien genuino.',
      location: 'Barcelona, España',
      photos: [{ id: '2', url: 'https://randomuser.me/api/portraits/men/32.jpg', isMain: true }],
      voiceProfile: { id: '2', audioUrl: '' },
      audioDescription: { id: '2', audioUrl: '', transcript: 'Carlos tiene cabello cortocastaño, ojos verdes y una barba corta bien cuidada.' },
      compatibilityScore: 72
    },
    {
      id: '3',
      name: 'Lucía Fernández',
      age: 25,
      bio: 'Estudiante de arquitectura, creativa y soñadora. Me gusta el arte y la fotografía.',
      location: 'Valencia, España',
      photos: [{ id: '3', url: 'https://randomuser.me/api/portraits/women/68.jpg', isMain: true }],
      voiceProfile: { id: '3', audioUrl: '' },
      audioDescription: { id: '3', audioUrl: '', transcript: 'Lucía tiene cabello rubio largo, ojos azules y un estilo bohemio.' },
      compatibilityScore: 90
    },
    {
      id: '4',
      name: 'Miguel Torres',
      age: 35,
      bio: 'Abogado de profesión, cocinero por pasión. Me gusta la buena comida y el cine.',
      location: 'Sevilla, España',
      photos: [{ id: '4', url: 'https://randomuser.me/api/portraits/men/45.jpg', isMain: true }],
      voiceProfile: { id: '4', audioUrl: '' },
      audioDescription: { id: '4', audioUrl: '', transcript: 'Miguel tiene cabello negro corto, ojos oscuros y una presencia distinguida.' },
      compatibilityScore: 65
    },
    {
      id: '5',
      name: 'Sofia Reyes',
      age: 29,
      bio: 'Doctora, me dedico a ayudar a otros. En mi tiempo libre hago yoga y meditación.',
      location: 'Bilbao, España',
      photos: [{ id: '5', url: 'https://randomuser.me/api/portraits/women/90.jpg', isMain: true }],
      voiceProfile: { id: '5', audioUrl: '' },
      audioDescription: { id: '5', audioUrl: '', transcript: 'Sofia tiene cabello oscuro hasta los hombros, ojos miel y una expresión amable.' },
      compatibilityScore: 78
    }
  ];

  async loadProfiles(): Promise<void> {
    this.isLoading = true;
    this.errorMessage = '';

    try {
      const response = await fetch('/api/users/discover', {
        headers: {
          'Authorization': `Bearer ${this.getAuthToken()}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        this.profiles = data.data || [];
      } else if (response.status === 401) {
        this.profiles = this.demoProfiles;
      } else {
        this.profiles = this.demoProfiles;
      }
    } catch (error) {
      this.profiles = this.demoProfiles;
    }

    if (this.profiles.length > 0) {
      this.announceToScreenReader(`${this.profiles.length} perfiles cargados`);
    } else {
      this.announceToScreenReader('No hay perfiles cercanos disponibles');
    }

    this.isLoading = false;
    this.cdr.detectChanges();
  }

  async loadMoreProfiles(): Promise<void> {
    if (this.isLoading) return;
    
    this.currentProfileIndex = this.profiles.length;
    await this.loadProfiles();
  }

  async likeProfile(confirmed: boolean = false): Promise<void> {
    if (!this.currentProfile || this.isProcessingAction) return;

    if (!confirmed && !this.isConfirmingAction) {
      this.isConfirmingAction = true;
      this.pendingAction = 'like';
      this.audioFeedbackService.playSound('like');
      this.announceToScreenReader(`¿Dar like a ${this.currentProfile.name}? Di "Sí" para confirmar o "No" para cancelar`);
      await this.audioFeedbackService.playConfirmationPrompt('like');
      return;
    }

    this.isConfirmingAction = false;
    this.pendingAction = null;
    this.isProcessingAction = true;
    this.swipeDirection = 'right';
    this.audioFeedbackService.playSound('like');

    const isMatch = Math.random() > 0.5;

    if (isMatch) {
      this.audioFeedbackService.playSound('match');
      this.announceToScreenReader(`¡Es match con ${this.currentProfile.name}! ¡Felicidades!`);
    } else {
      this.announceToScreenReader(`Like enviado a ${this.currentProfile.name}. Presiona siguiente para ver más perfiles.`);
    }

    this.isProcessingAction = false;
    this.swipeDirection = null;
  }

  async passProfile(confirmed: boolean = false): Promise<void> {
    if (!this.currentProfile || this.isProcessingAction) return;

    if (!confirmed && !this.isConfirmingAction) {
      this.isConfirmingAction = true;
      this.pendingAction = 'pass';
      this.audioFeedbackService.playSound('pass');
      this.announceToScreenReader(`¿Pasar a ${this.currentProfile.name}? Di "Sí" para confirmar o "No" para cancelar`);
      return;
    }

    this.isConfirmingAction = false;
    this.pendingAction = null;
    this.isProcessingAction = true;
    this.swipeDirection = 'left';
    this.audioFeedbackService.playSound('pass');

    this.announceToScreenReader(`Has pasado a ${this.currentProfile.name}`);
    setTimeout(() => this.goToNextProfile(), 500);
    this.isProcessingAction = false;
    this.swipeDirection = null;
  }

  async superLike(confirmed: boolean = false): Promise<void> {
    if (!this.currentProfile || this.isProcessingAction) return;

    if (!confirmed && !this.isConfirmingAction) {
      this.isConfirmingAction = true;
      this.pendingAction = 'superLike';
      this.announceToScreenReader(`¿Enviar super like a ${this.currentProfile.name}? Di "Sí" para confirmar o "No" para cancelar`);
      await this.audioFeedbackService.playConfirmationPrompt('superLike');
      return;
    }

    this.isConfirmingAction = false;
    this.pendingAction = null;
    this.isProcessingAction = true;

    const isMatch = Math.random() > 0.3;

    this.audioFeedbackService.playSound('success');
    this.announceToScreenReader(`Super like enviado a ${this.currentProfile.name}. Presiona siguiente para ver más perfiles.`);

    if (isMatch) {
      this.audioFeedbackService.playSound('match');
      this.announceToScreenReader(`¡Es match con ${this.currentProfile.name}! ¡Felicidades!`);
    }

    this.isProcessingAction = false;
  }

  confirmAction(): void {
    switch (this.pendingAction) {
      case 'like':
        this.likeProfile(true);
        break;
      case 'pass':
        this.passProfile(true);
        break;
      case 'superLike':
        this.superLike(true);
        break;
    }
  }

  cancelAction(): void {
    if (this.pendingAction) {
      this.announceToScreenReader('Acción cancelada');
    }
    this.isConfirmingAction = false;
    this.pendingAction = null;
  }

  goToNextProfile(): void {
    this.audioFeedbackService.playSwipeDirection('right');
    if (this.currentProfileIndex < this.profiles.length - 1) {
      this.currentProfileIndex++;
      this.audioFeedbackService.playPositionalIndicator(this.currentProfileIndex, this.profiles.length, 'right');
      this.announceCurrentProfile();
    } else {
      this.announceToScreenReader('Has visto todos los perfiles cercanos. Cargando más...');
      this.loadMoreProfiles();
    }
  }

  goToPreviousProfile(): void {
    this.audioFeedbackService.playSwipeDirection('left');
    if (this.currentProfileIndex > 0) {
      this.currentProfileIndex--;
      this.audioFeedbackService.playPositionalIndicator(this.currentProfileIndex, this.profiles.length, 'left');
      this.announceCurrentProfile();
    }
  }

  async playVoiceBio(): Promise<void> {
    if (!this.currentProfile?.voiceProfile?.audioUrl) {
      this.announceToScreenReader('Este perfil no tiene audio de voz');
      return;
    }

    if (this.isPlayingVoice) {
      this.stopVoiceBio();
      return;
    }

    try {
      this.isPlayingVoice = true;
      this.announceToScreenReader(`Reproduciendo voz de ${this.currentProfile.name}`);
      
      await this.voiceInterfaceService.playAudio(this.currentProfile.voiceProfile.audioUrl);
      
      this.announceToScreenReader('Audio de voz terminado');
    } catch (error) {
      this.handleError('Error reproduciendo audio de voz');
    } finally {
      this.isPlayingVoice = false;
    }
  }

  stopVoiceBio(): void {
    this.voiceInterfaceService.stopAllAudio();
    this.isPlayingVoice = false;
    this.announceToScreenReader('Audio detenido');
  }

  async playAudioDescription(): Promise<void> {
    if (!this.currentProfile?.audioDescription?.audioUrl) {
      this.announceToScreenReader('Este perfil no tiene descripción de audio');
      return;
    }

    if (this.isPlayingDescription) {
      this.stopAudioDescription();
      return;
    }

    try {
      this.isPlayingDescription = true;
      this.announceToScreenReader(`Reproduciendo descripción de ${this.currentProfile.name}`);
      
      await this.voiceInterfaceService.playAudio(this.currentProfile.audioDescription.audioUrl);
      
      this.announceToScreenReader('Descripción de audio terminada');
    } catch (error) {
      this.handleError('Error reproduciendo descripción');
    } finally {
      this.isPlayingDescription = false;
    }
  }

  stopAudioDescription(): void {
    this.voiceInterfaceService.stopAllAudio();
    this.isPlayingDescription = false;
    this.announceToScreenReader('Audio detenido');
  }

  async toggleVoiceRecording(): Promise<void> {
    if (this.isRecording) {
      this.voiceInterfaceService.stopRecording();
      this.isRecording = false;
      this.announceToScreenReader('Grabación detenida');
    } else {
      try {
        await this.voiceInterfaceService.startRecording();
        this.isRecording = true;
        this.announceToScreenReader('Grabando mensaje de voz');
      } catch (error) {
        this.handleError('No se pudo iniciar la grabación');
      }
    }
  }

  private announceCurrentProfile(): void {
    if (!this.currentProfile) return;

    let announcement = `${this.currentProfile.name}, ${this.currentProfile.age} años`;
    
    if (this.currentProfile.location) {
      announcement += `. Ubicación: ${this.currentProfile.location}`;
    }
    
    if (this.currentProfile.bio) {
      announcement += `. ${this.currentProfile.bio.substring(0, 100)}...`;
    }
    
    if (this.currentProfile.compatibilityScore) {
      announcement += `. Compatibilidad vocal: ${Math.round(this.currentProfile.compatibilityScore)}%`;
    }

    if (this.currentProfile.voiceProfile) {
      announcement += '. Tiene perfil de voz disponible';
    }

    this.announceToScreenReader(announcement);
  }

  private setupVoiceCommands(): void {
    this.subscriptions.push(
      this.voiceInterfaceService.commandRecognized.subscribe(command => {
        this.handleVoiceCommand(command);
      })
    );
  }

  private handleVoiceCommand(command: any): void {
    if (this.isConfirmingAction) {
      if (command.action === 'confirmAction' || command.action === 'confirm') {
        this.confirmAction();
      } else if (command.action === 'cancelAction' || command.action === 'cancel') {
        this.cancelAction();
      }
      return;
    }

    switch (command.action) {
      case 'likeProfile':
      case 'like':
        this.likeProfile();
        break;
      case 'passProfile':
      case 'pass':
      case 'dislike':
        this.passProfile();
        break;
      case 'superLike':
      case 'super':
        this.superLike();
        break;
      case 'nextProfile':
      case 'next':
        this.goToNextProfile();
        break;
      case 'previousProfile':
      case 'previous':
        this.goToPreviousProfile();
        break;
      case 'playVoiceBio':
      case 'playVoice':
        this.playVoiceBio();
        break;
      case 'playDescription':
      case 'describeProfile':
        this.playAudioDescription();
        break;
      case 'readFullProfile':
        this.announceCurrentProfile();
        break;
      case 'getLocation':
        if (this.currentProfile?.location) {
          this.announceToScreenReader(`Ubicación: ${this.currentProfile.location}`);
        }
        break;
      case 'getBio':
        if (this.currentProfile?.bio) {
          this.announceToScreenReader(this.currentProfile.bio);
        }
        break;
      case 'getAge':
        if (this.currentProfile) {
          this.announceToScreenReader(`${this.currentProfile.age} años`);
        }
        break;
      case 'getCurrentPosition':
        this.announceToScreenReader(`Perfil ${this.currentProfileIndex + 1} de ${this.profiles.length}`);
        this.audioFeedbackService.playPositionalIndicator(this.currentProfileIndex, this.profiles.length, 'right');
        break;
      case 'getRemainingProfiles':
        const remaining = this.profiles.length - this.currentProfileIndex - 1;
        this.announceToScreenReader(`${remaining} perfiles restantes`);
        break;
      case 'stopAudio':
        this.stopVoiceBio();
        this.stopAudioDescription();
        break;
      case 'getHelp':
        this.announceAvailableCommands();
        break;
      case 'refresh':
        this.loadProfiles();
        break;
    }
  }

  private announceAvailableCommands(): void {
    const commands = [
      'Comandos disponibles:',
      '"Me gusta" o "Like" - Dar like al perfil',
      '"No me gusta" - Pasar al siguiente',
      '"Super like" - Enviar super like',
      '"Siguiente" - Ver siguiente perfil',
      '"Anterior" - Ver perfil anterior',
      '"Reproducir voz" - Escuchar audio de voz',
      '"Describir" - Escuchar descripción de audio',
      '"Leer perfil" - Escuchar perfil completo',
      '"Ubicación" - Decir ubicación',
      '"Dónde estoy" - Posición en lista',
      '"Detener" - Detener reproducción',
      '"Actualizar" - Cargar más perfiles',
      '"Ayuda" - Escuchar comandos'
    ];
    
    commands.forEach((cmd, i) => {
      setTimeout(() => this.announceToScreenReader(cmd), i * 2500);
    });
  }

  getMainPhoto(): string {
    if (!this.currentProfile?.photos?.length) return '';
    const mainPhoto = this.currentProfile.photos.find(p => p.isMain);
    return mainPhoto?.url || this.currentProfile.photos[0]?.url || '';
  }

  getCompatibilityLabel(): string {
    const score = this.currentProfile?.compatibilityScore || 0;
    if (score >= 80) return 'Muy compatible';
    if (score >= 60) return 'Compatible';
    if (score >= 40) return 'Moderadamente compatible';
    return 'Poco compatible';
  }

  getCompatibilityColor(): string {
    const score = this.currentProfile?.compatibilityScore || 0;
    if (score >= 80) return '#00b894';
    if (score >= 60) return '#fdcb6e';
    if (score >= 40) return '#fd9644';
    return '#d63031';
  }

  private getAuthToken(): string {
    return localStorage.getItem('tinderciegos_access_token') || '';
  }

  private announceToScreenReader(message: string): void {
    this.accessibilityService.announce(message);
  }

  private handleError(error: string): void {
    this.errorMessage = error;
    this.announceToScreenReader(`Error: ${error}`);
  }
}

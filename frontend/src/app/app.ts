import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, Router } from '@angular/router';
import { AccessibilityService } from './services/accessibility.service';
import { VoiceInterfaceService } from './services/voice-interface.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet],
  templateUrl: './app.html',
  styleUrls: ['./app.scss']
})
export class App implements OnInit, OnDestroy {
  title = 'TinderCiegos';
  
  // Voice Control State
  isRecording = false;
  isListening = false;
  
  // Navigation State
  currentSection = 'discover';
  showKeyboardHelp = false;
  
  // Profile Data (Mock)
  currentProfile = {
    id: 1,
    name: 'María García',
    age: 28,
    location: 'Madrid, España',
    bio: 'Apasionada de la música y la naturaleza. Busco conexiones significativas.',
    voiceBio: 'https://example.com/voice-bio-1.mp3',
    audioDescription: 'https://example.com/audio-desc-1.mp3'
  };
  
  // UI State
  statusMessage = '';
  
  // Tutorial State
  showTutorial = true;
  isTutorialActive = false;
  
  // Subscriptions
  private subscriptions: Subscription[] = [];

  constructor(
    private accessibilityService: AccessibilityService,
    private voiceInterfaceService: VoiceInterfaceService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Initialize accessibility services
    this.accessibilityService.initialize();
    
    // Subscribe to voice interface events
    this.setupVoiceInterface();
    
    // Subscribe to voice command events
    this.setupVoiceCommands();
    
    // Set up keyboard navigation
    this.setupKeyboardNavigation();
  }

  ngOnDestroy(): void {
    // Clean up subscriptions
    this.subscriptions.forEach(sub => sub.unsubscribe());
    this.voiceInterfaceService.cleanup();
  }

  // Voice Control Methods
  private setupVoiceInterface(): void {
    // Voice recording state
    this.subscriptions.push(
      this.voiceInterfaceService.isRecording.subscribe(isRecording => {
        this.isRecording = isRecording;
      })
    );

    this.subscriptions.push(
      this.voiceInterfaceService.isListening.subscribe(isListening => {
        this.isListening = isListening;
      })
    );

    // Voice commands
    this.subscriptions.push(
      this.voiceInterfaceService.commandRecognized.subscribe(command => {
        this.executeVoiceCommand(command);
      })
    );

    // Audio levels (for visual feedback)
    this.subscriptions.push(
      this.voiceInterfaceService.audioLevel.subscribe(level => {
        // Update visual feedback if needed
        console.log('Audio level:', level);
      })
    );

    // Error handling
    this.subscriptions.push(
      this.voiceInterfaceService.error.subscribe(error => {
        this.announceToScreenReader(`Error: ${error}`);
        this.showStatusMessage(error, 'error');
      })
    );
  }

  private setupVoiceCommands(): void {
    // Listen for custom voice command events
    document.addEventListener('voiceCommand', (event: any) => {
      const command = event.detail;
      this.executeVoiceCommand(command);
    });
  }

  private executeVoiceCommand(command: any): void {
    this.announceToScreenReader(`Ejecutando: ${command.action}`);
    
    switch (command.action) {
      // Navegación
      case 'navigateNext':
        this.nextProfile();
        break;
      case 'navigatePrevious':
        this.previousProfile();
        break;
      case 'navigateDiscover':
        this.navigateTo('discover');
        break;
      case 'navigateProfile':
        this.navigateTo('profile');
        break;
      case 'navigateMatches':
      case 'openChat':
        this.navigateTo('messages');
        break;
      case 'navigateVoice':
        this.navigateTo('voice');
        break;
      case 'navigateSettings':
      case 'openAccessibilitySettings':
        this.navigateTo('accessibility');
        break;
      case 'openMenu':
      case 'goHome':
        this.navigateTo('discover');
        break;
      case 'goBack':
        this.goBack();
        break;

      // Perfiles
      case 'likeProfile':
        this.likeProfile();
        break;
      case 'passProfile':
        this.passProfile();
        break;
      case 'superLike':
        this.superLike();
        break;

      // Audio
      case 'describeProfile':
      case 'playDescription':
        this.playProfileAudio();
        break;
      case 'playVoiceBio':
        this.playVoiceBio();
        break;
      case 'stopAudio':
        this.stopAllAudio();
        break;
      case 'volumeUp':
        this.adjustVolume(0.1);
        break;
      case 'volumeDown':
        this.adjustVolume(-0.1);
        break;

      // Mensajes
      case 'startVoiceMessage':
        this.startMessage();
        break;
      case 'readMessages':
      case 'readRecentMessages':
        this.readMessages();
        break;
      case 'newMessage':
        this.navigateTo('messages');
        break;

      // Información
      case 'readFullProfile':
        this.readFullProfile();
        break;
      case 'getAge':
      case 'getLocation':
      case 'getBio':
        this.getProfileInfo(command.action);
        break;
      case 'getCurrentPosition':
      case 'getProfilesCount':
      case 'getRemainingProfiles':
        this.getPositionInfo(command.action);
        break;

      // Confirmación
      case 'confirmAction':
        this.confirmVoiceAction();
        break;
      case 'cancelAction':
        this.cancelVoiceAction();
        break;

      // Ayuda
      case 'getHelp':
        this.announceAvailableCommands();
        break;

      // Configuración
      case 'changeSpeed':
      case 'configureVoice':
        this.configureVoice();
        break;

      default:
        this.announceToScreenReader('Comando no reconocido');
    }
  }

  // Public Voice Control Methods
  async toggleVoiceControl(): Promise<void> {
    this.voiceInterfaceService.toggleContinuousMode();
    const isNowListening = !this.isListening;
    this.isListening = isNowListening;
    this.announceToScreenReader(isNowListening ? 'Escuchando comando de voz' : 'Control por voz desactivado');
  }

  getVoiceStatusLabel(): string {
    if (this.isRecording) return 'Grabando voz';
    if (this.isListening) return 'Procesando comando';
    return 'Control por voz inactivo';
  }

  getVoiceButtonLabel(): string {
    if (this.isRecording) return 'Detener grabación';
    return 'Iniciar comando de voz';
  }

  getVoiceButtonText(): string {
    if (this.isRecording) return 'Detener';
    return 'Hablar';
  }

  // Navigation Methods
  navigateTo(section: string): void {
    this.currentSection = section;
    this.announceToScreenReader(`Navegando a: ${this.getSectionTitle(this.currentSection)}`);
    
    const routes: { [key: string]: string[] } = {
      discover: ['/discover'],
      matches: ['/matches'],
      messages: ['/matches'],
      profile: ['/profile'],
      voice: ['/voice-profile'],
      accessibility: ['/accessibility-settings']
    };
    
    const route = routes[section];
    if (route) {
      this.router.navigate(route);
    }
    
    this.focusContentArea();
  }

  getSectionTitle(section: string): string {
    const titles = {
      discover: 'Descubrir perfiles',
      matches: 'Tus matches',
      messages: 'Mensajes',
      profile: 'Tu perfil',
      accessibility: 'Configuración de accesibilidad'
    };
    return titles[section as keyof typeof titles] || section;
  }

  getContentAreaLabel(): string {
    return `Sección: ${this.getSectionTitle(this.currentSection)}`;
  }

  // Profile Methods
  nextProfile(): void {
    // In a real app, this would load the next profile
    this.currentProfile = {
      ...this.currentProfile,
      id: Math.floor(Math.random() * 1000),
      name: ['Ana López', 'Carlos Martínez', 'Lucía Fernández'][Math.floor(Math.random() * 3)]
    };
    this.announceToScreenReader(`Siguiente perfil: ${this.currentProfile.name}`);
    this.focusContentArea();
  }

  likeProfile(): void {
    this.announceToScreenReader(`Te gustó ${this.currentProfile.name}`);
    this.showStatusMessage(`¡Like enviado a ${this.currentProfile.name}!`, 'success');
    this.nextProfile();
  }

  passProfile(): void {
    this.announceToScreenReader(`Pasaste ${this.currentProfile.name}`);
    this.nextProfile();
  }

  async startMessage(): Promise<void> {
    this.announceToScreenReader('Iniciando mensaje de voz');
    this.showStatusMessage('Graba tu mensaje de voz', 'info');
    
    // In a real app, this would open a message interface
    setTimeout(() => {
      this.navigateTo('messages');
    }, 1000);
  }

  // Audio Methods
  async playProfileAudio(): Promise<void> {
    try {
      await this.voiceInterfaceService.playAudio(this.currentProfile.audioDescription);
      this.announceToScreenReader(`Reproduciendo descripción de ${this.currentProfile.name}`);
    } catch (error) {
      this.announceToScreenReader('Error reproduciendo el audio');
    }
  }

  async playVoiceBio(): Promise<void> {
    try {
      await this.voiceInterfaceService.playAudio(this.currentProfile.voiceBio);
      this.announceToScreenReader(`Reproduciendo voz de ${this.currentProfile.name}`);
    } catch (error) {
      this.announceToScreenReader('Error reproduciendo la muestra de voz');
    }
  }

  stopAllAudio(): void {
    this.voiceInterfaceService.stopAllAudio();
    this.accessibilityService.stopSpeaking();
    this.announceToScreenReader('Audio detenido');
  }

  adjustVolume(change: number): void {
    // In a real app, this would adjust system/app volume
    this.announceToScreenReader(`Volumen ${change > 0 ? 'aumentado' : 'reducido'}`);
  }

  // Navigation Methods - Nuevos para comandos de voz
  previousProfile(): void {
    this.announceToScreenReader('Perfil anterior');
  }

  goBack(): void {
    this.router.navigate(['/discover']);
    this.announceToScreenReader('Volviendo a descubrir');
  }

  // Profile Methods - Nuevos para comandos de voz
  superLike(): void {
    this.announceToScreenReader(`Super like enviado a ${this.currentProfile.name}`);
    this.showStatusMessage(`¡Super Like enviado a ${this.currentProfile.name}!`, 'success');
    this.nextProfile();
  }

  readFullProfile(): void {
    this.announceToScreenReader(`Perfil: ${this.currentProfile.name}, ${this.currentProfile.age} años`);
  }

  getProfileInfo(infoType: string): void {
    switch (infoType) {
      case 'getAge':
        this.announceToScreenReader(`${this.currentProfile.name} tiene ${this.currentProfile.age} años`);
        break;
      case 'getLocation':
        this.announceToScreenReader(`Ubicación: ${this.currentProfile.location}`);
        break;
      case 'getBio':
        this.announceToScreenReader(this.currentProfile.bio || 'Sin biografía');
        break;
    }
  }

  getPositionInfo(infoType: string): void {
    switch (infoType) {
      case 'getCurrentPosition':
        this.announceToScreenReader(`Estás en la sección ${this.getSectionTitle(this.currentSection)}`);
        break;
      case 'getProfilesCount':
        this.announceToScreenReader('Hay perfiles disponibles para ver');
        break;
      case 'getRemainingProfiles':
        this.announceToScreenReader('Quedan perfiles por ver');
        break;
    }
  }

  // Message Methods - Nuevos para comandos de voz
  readMessages(): void {
    this.announceToScreenReader('Leyendo tus mensajes recientes');
  }

  // Voice Configuration - Nuevos para comandos de voz
  configureVoice(): void {
    this.navigateTo('accessibility');
    this.announceToScreenReader('Configurando opciones de voz');
  }

  // Confirmation Methods - Nuevos para comandos de voz
  confirmVoiceAction(): void {
    this.announceToScreenReader('Acción confirmada');
    this.showStatusMessage('Acción confirmada', 'success');
  }

  cancelVoiceAction(): void {
    this.announceToScreenReader('Acción cancelada');
    this.showStatusMessage('Acción cancelada', 'info');
  }

  // Help Methods
  toggleKeyboardHelp(): void {
    this.showKeyboardHelp = !this.showKeyboardHelp;
    this.announceToScreenReader(`Ayuda de teclado ${this.showKeyboardHelp ? 'mostrada' : 'oculta'}`);
  }

  private announceAvailableCommands(): void {
    const commands = [
      'Comandos de voz disponibles:',
      // Navegación
      '- "Ir a descubrir" para ir a perfiles',
      '- "Ir a mensajes" para ver matches',
      '- "Ir a perfil" para tu perfil',
      '- "Ir a configuración" para accesibilidad',
      '- "Menú" o "Inicio" para volver',
      // Descubrir
      '- "Siguiente perfil" o "Siguiente" para ver siguiente',
      '- "Me gusta" para dar like',
      '- "No me gusta" para pasar',
      '- "Super like" para destacar',
      // Audio
      '- "Reproducir voz" para escuchar audio del perfil',
      '- "Describir perfil" para descripción',
      '- "Detener audio" para parar',
      '- "Subir volumen" o "Bajar volumen"',
      // Chat
      '- "Abrir chat" para mensajes',
      '- "Grabar mensaje" para mensaje de voz',
      // Ayuda
      '- "Ayuda" para repetir esta lista',
      '- "Sí" para confirmar, "No" para cancelar'
    ];
    
    commands.forEach((command, index) => {
      setTimeout(() => {
        this.announceToScreenReader(command);
      }, index * 2500); // 2.5 seconds between commands
    });
  }

  // Keyboard Navigation
  private setupKeyboardNavigation(): void {
    document.addEventListener('keydown', (event) => {
      // Handle global keyboard shortcuts
      switch (event.key) {
        case 'Escape':
          this.handleEscapeKey();
          break;
        case 'F1':
          event.preventDefault();
          this.announceAvailableCommands();
          break;
        case '?':
          if (event.shiftKey) {
            event.preventDefault();
            this.toggleKeyboardHelp();
          }
          break;
      }
    });
  }

  private handleEscapeKey(): void {
    if (this.showKeyboardHelp) {
      this.showKeyboardHelp = false;
      this.announceToScreenReader('Ayuda cerrada');
    } else if (this.isRecording) {
      this.voiceInterfaceService.cancelRecording();
      this.announceToScreenReader('Grabación cancelada');
    } else if (this.isTutorialActive) {
      this.skipTutorial();
    }
  }

  // Voice Tutorial
  private async startVoiceTutorial(): Promise<void> {
    this.isTutorialActive = true;
    this.showTutorial = true;
    
    await this.delay(1500);
    
    this.voiceInterfaceService.speak('Bienvenido a TinderCiegos. Te explico cómo usar la app.');
    await this.delay(4000);
    
    this.voiceInterfaceService.speak('Usa los botones de abajo para navegar: Descubrir, Mensajes, Perfil y Accesibilidad.');
    await this.delay(5000);
    
    this.voiceInterfaceService.speak('En Descubrir, puedes usar los comandos: "Me gusta" para indicar que te gusta alguien, o "No me gusta" para pasar al siguiente.');
    await this.delay(7000);
    
    this.voiceInterfaceService.speak('También puedes decir "reproducir voz" para escuchar el audio del perfil, o "describir perfil" para escuchar una descripción.');
    await this.delay(7000);
    
    this.voiceInterfaceService.speak('Para activar el micrófono, presiona el botón de micrófono en la parte superior. También puedes decir "ayuda" en cualquier momento para escuchar todos los comandos disponibles.');
    await this.delay(8000);
    
    this.voiceInterfaceService.speak('En Mensajes puedes ver tus conversaciones. Di "abrir chat" para entrar a chatear.');
    await this.delay(6000);
    
    this.voiceInterfaceService.speak('En Perfil puedes editar tu información personal y tu bio de voz.');
    await this.delay(5000);
    
    this.voiceInterfaceService.speak('En Accesibilidad puedes ajustar la velocidad de la voz y ver todos los comandos disponibles.');
    await this.delay(6000);
    
    this.voiceInterfaceService.speak('¡Listo! Ya puedes usar la app. Presiona Escape en cualquier momento para saltar este mensaje la próxima vez.');
    await this.delay(5000);
    
    this.isTutorialActive = false;
    this.announceToScreenReader('TinderCiegos cargada. Usa Tab para navegar o di "ayuda" para escuchar los comandos.');
  }

  skipTutorial(): void {
    this.voiceInterfaceService.stopSpeaking();
    this.isTutorialActive = false;
    this.announceToScreenReader('Tutorial terminado. Ya puedes usar la app.');
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Focus Management
  private focusContentArea(): void {
    setTimeout(() => {
      const contentElement = document.querySelector('.main-content');
      if (contentElement) {
        (contentElement as HTMLElement).focus();
      }
    }, 100);
  }

  // Accessibility Utilities
  private announceToScreenReader(message: string): void {
    this.accessibilityService.announce(message);
    this.showStatusMessage(message, 'info');
  }

  private showStatusMessage(message: string, type: 'info' | 'success' | 'error' = 'info'): void {
    this.statusMessage = message;
    
    // Auto-hide message after 3 seconds
    setTimeout(() => {
      this.statusMessage = '';
    }, 3000);
  }

  // Accessibility Features
  isHighContrastMode(): boolean {
    return document.body.classList.contains('high-contrast');
  }

  isLargeTextMode(): boolean {
    return document.body.classList.contains('large-text');
  }

  toggleHighContrast(): void {
    document.body.classList.toggle('high-contrast');
    const enabled = this.isHighContrastMode();
    this.announceToScreenReader(`Modo alto contraste ${enabled ? 'activado' : 'desactivado'}`);
  }

  toggleLargeText(): void {
    document.body.classList.toggle('large-text');
    const enabled = this.isLargeTextMode();
    this.announceToScreenReader(`Texto grande ${enabled ? 'activado' : 'desactivado'}`);
  }
}

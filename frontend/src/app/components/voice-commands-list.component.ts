import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { VoiceInterfaceService } from '../services/voice-interface.service';
import { AccessibilityService } from '../services/accessibility.service';

export interface VoiceCommandInfo {
  category: string;
  icon: string;
  commands: { phrase: string; action: string; description: string }[];
}

@Component({
  selector: 'app-voice-commands-list',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './voice-commands-list.html',
  styleUrls: ['./voice-commands-list.scss']
})
export class VoiceCommandsListComponent implements OnInit, OnDestroy {
  commands: VoiceCommandInfo[] = [];
  expandedCategory: string | null = null;
  isSpeaking = false;
  
  private subscriptions: Subscription[] = [];

  constructor(
    private voiceInterfaceService: VoiceInterfaceService,
    private accessibilityService: AccessibilityService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.initializeCommands();
    this.announceToScreenReader('Lista de comandos de voz cargada. Di "ayuda" en cualquier momento para escuchar los comandos.');
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
    this.voiceInterfaceService.stopSpeaking();
  }

  private initializeCommands(): void {
    this.commands = [
      {
        category: 'Descubrir Perfiles',
        icon: '💕',
        commands: [
          { phrase: 'me gusta', action: 'likeProfile', description: 'Dar like al perfil actual' },
          { phrase: 'sí me gusta', action: 'likeProfile', description: 'Confirmar que te gusta el perfil' },
          { phrase: 'no me gusta', action: 'passProfile', description: 'Pasar al siguiente perfil' },
          { phrase: 'super like', action: 'superLike', description: 'Enviar un super like especial' },
          { phrase: 'siguiente perfil', action: 'navigateNext', description: 'Ver el siguiente perfil' },
          { phrase: 'siguiente', action: 'navigateNext', description: 'Avanzar al siguiente' },
          { phrase: 'perfil anterior', action: 'navigatePrevious', description: 'Ver el perfil anterior' },
          { phrase: 'describir perfil', action: 'describeProfile', description: 'Escuchar la descripción del perfil' }
        ]
      },
      {
        category: 'Navegación',
        icon: '🧭',
        commands: [
          { phrase: 'ir a descubrir', action: 'navigateDiscover', description: 'Ir a la sección de descubrir perfiles' },
          { phrase: 'ir a perfil', action: 'navigateProfile', description: 'Ir a tu perfil de usuario' },
          { phrase: 'ir a mensajes', action: 'navigateMatches', description: 'Ir a tus matches y mensajes' },
          { phrase: 'menú principal', action: 'openMenu', description: 'Abrir el menú de navegación' },
          { phrase: 'menú', action: 'openMenu', description: 'Abrir el menú' },
          { phrase: 'inicio', action: 'goHome', description: 'Volver a la pantalla principal' },
          { phrase: 'volver', action: 'goBack', description: 'Volver a la pantalla anterior' },
          { phrase: 'anterior', action: 'navigatePrevious', description: 'Ir al elemento anterior' },
          { phrase: 'atrás', action: 'navigatePrevious', description: 'Volver atrás' }
        ]
      },
      {
        category: 'Audio y Voz',
        icon: '🔊',
        commands: [
          { phrase: 'reproducir voz', action: 'playVoiceBio', description: 'Escuchar el audio de voz del perfil' },
          { phrase: 'reproducir descripción', action: 'playDescription', description: 'Escuchar la descripción de audio' },
          { phrase: 'detener audio', action: 'stopAudio', description: 'Detener cualquier reproducción de audio' },
          { phrase: 'subir volumen', action: 'volumeUp', description: 'Aumentar el volumen' },
          { phrase: 'bajar volumen', action: 'volumeDown', description: 'Reducir el volumen' }
        ]
      },
      {
        category: 'Chat y Mensajes',
        icon: '💬',
        commands: [
          { phrase: 'abrir chat', action: 'openChat', description: 'Abrir la conversación' },
          { phrase: 'abrir conversación', action: 'openChat', description: 'Entrar a una conversación' },
          { phrase: 'leer mensajes', action: 'readMessages', description: 'Escuchar los últimos mensajes' },
          { phrase: 'leer últimos mensajes', action: 'readRecentMessages', description: 'Escuchar los mensajes más recientes' },
          { phrase: 'enviar mensaje de voz', action: 'startVoiceMessage', description: 'Grabar un mensaje de voz' },
          { phrase: 'grabar mensaje', action: 'startVoiceMessage', description: 'Iniciar grabación de mensaje' },
          { phrase: 'dejar de grabar', action: 'stopRecording', description: 'Detener la grabación' }
        ]
      },
      {
        category: 'Información del Perfil',
        icon: '👤',
        commands: [
          { phrase: 'perfil completo', action: 'readFullProfile', description: 'Escuchar el perfil completo' },
          { phrase: 'leer perfil', action: 'describeProfile', description: 'Escuchar la descripción del perfil' },
          { phrase: 'edad', action: 'getAge', description: 'Decir la edad del perfil' },
          { phrase: 'ubicación', action: 'getLocation', description: 'Decir la ubicación del perfil' },
          { phrase: 'bio', action: 'getBio', description: 'Escuchar la biografía del perfil' },
          { phrase: 'dónde estoy', action: 'getCurrentPosition', description: 'Decir en qué posición estás' },
          { phrase: 'cuántos perfiles quedan', action: 'getRemainingProfiles', description: 'Decir cuántos perfiles quedan' }
        ]
      },
      {
        category: 'Configuración',
        icon: '⚙️',
        commands: [
          { phrase: 'configuración de accesibilidad', action: 'openAccessibilitySettings', description: 'Abrir ajustes de accesibilidad' },
          { phrase: 'configuración', action: 'openAccessibilitySettings', description: 'Abrir configuración' },
          { phrase: 'accesibilidad', action: 'openAccessibilitySettings', description: 'Abrir opciones de accesibilidad' },
          { phrase: 'cambiar velocidad', action: 'changeSpeed', description: 'Cambiar velocidad de la voz' },
          { phrase: 'configurar voz', action: 'configureVoice', description: 'Configurar la voz' }
        ]
      },
      {
        category: 'Ayuda',
        icon: '❓',
        commands: [
          { phrase: 'ayuda', action: 'getHelp', description: 'Escuchar los comandos disponibles' },
          { phrase: 'comandos disponibles', action: 'getHelp', description: 'Lista de todos los comandos' },
          { phrase: 'qué puedo decir', action: 'getHelp', description: 'Ver qué comandos puedes usar' }
        ]
      },
      {
        category: 'Confirmación',
        icon: '✓',
        commands: [
          { phrase: 'sí', action: 'confirmAction', description: 'Confirmar una acción' },
          { phrase: 'ok', action: 'confirmAction', description: 'Confirmar con ok' },
          { phrase: 'vale', action: 'confirmAction', description: 'Confirmar' },
          { phrase: 'de acuerdo', action: 'confirmAction', description: 'Confirmar' },
          { phrase: 'no', action: 'cancelAction', description: 'Cancelar una acción' },
          { phrase: 'cancelar', action: 'cancelAction', description: 'Cancelar' }
        ]
      }
    ];
  }

  toggleCategory(category: string): void {
    this.expandedCategory = this.expandedCategory === category ? null : category;
    this.announceToScreenReader(this.expandedCategory 
      ? `Categoría ${category} expandida`
      : `Categoría ${category} contraída`);
  }

  speakCommand(phrase: string, description: string): void {
    if (this.isSpeaking) {
      this.voiceInterfaceService.stopSpeaking();
      this.isSpeaking = false;
      return;
    }

    this.isSpeaking = true;
    this.voiceInterfaceService.speak(`Di: "${phrase}". ${description}`);
    
    setTimeout(() => {
      this.isSpeaking = false;
    }, 5000);
  }

  speakAllCommands(): void {
    this.voiceInterfaceService.speak('Comandos de voz disponibles. ');
    
    let delay = 1000;
    this.commands.forEach(category => {
      category.commands.forEach(cmd => {
        setTimeout(() => {
          this.voiceInterfaceService.speak(`"${cmd.phrase}": ${cmd.description}`);
        }, delay);
        delay += 3000;
      });
    });
  }

  goBack(): void {
    this.router.navigate(['/accessibility-settings']);
  }

  private announceToScreenReader(message: string): void {
    this.accessibilityService.announce(message);
  }
}

import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { VoiceInterfaceService } from '../services/voice-interface.service';
import { AccessibilityService } from '../services/accessibility.service';

export interface TutorialLine {
  text: string;
  duration: number;
}

@Component({
  selector: 'app-tutorial',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './tutorial.html',
  styleUrls: ['./tutorial.scss']
})
export class TutorialComponent implements OnInit, OnDestroy {
  isPlaying = false;
  currentLineIndex = -1;
  tutorialComplete = false;
  canSkip = false;
  
  tutorialLines: TutorialLine[] = [
    { text: 'Bienvenido a TinderCiegos. Te explico cómo usar la app.', duration: 6000 },
    { text: 'Usa los botones de abajo para navegar: Descubrir, Mensajes, Perfil y Accesibilidad.', duration: 7000 },
    { text: 'En Descubrir, puedes usar los comandos: Me gusta para indicar que te gusta alguien, o No me gusta para pasar al siguiente.', duration: 9000 },
    { text: 'También puedes decir Super like para destacar un perfil, o simplemente siguiente para ver el siguiente.', duration: 9000 },
    { text: 'Di reproducir voz para escuchar el audio del perfil, o describir perfil para escuchar la descripción.', duration: 9000 },
    { text: 'Para activar el micrófono, presiona el botón de micrófono en la parte superior. También puedes decir ayuda en cualquier momento para escuchar todos los comandos disponibles.', duration: 10000 },
    { text: 'En Mensajes puedes ver tus conversaciones. Di abrir chat para entrar a chatear.', duration: 8000 },
    { text: 'En Perfil puedes editar tu información personal y tu bio de voz.', duration: 7000 },
    { text: 'En Accesibilidad puedes ajustar la velocidad de la voz y ver todos los comandos disponibles.', duration: 8000 },
    { text: '¡Listo! Ya puedes usar la app. Presiona F1 en cualquier momento para escuchar los comandos de nuevo.', duration: 7000 }
  ];

  private tutorialTimer: any = null;
  private keyHandler: any = null;

  constructor(
    private voiceInterfaceService: VoiceInterfaceService,
    private accessibilityService: AccessibilityService,
    private cdr: ChangeDetectorRef,
    private router: Router
  ) {}

  ngOnInit(): void {
    setTimeout(() => {
      this.canSkip = true;
      this.cdr.detectChanges();
    }, 1500);
    
    this.keyHandler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        this.skipTutorial();
      }
    };
    document.addEventListener('keydown', this.keyHandler);
    
    setTimeout(() => {
      this.startTutorial();
    }, 2000);
  }

  ngOnDestroy(): void {
    this.stopTutorial();
    if (this.keyHandler) {
      document.removeEventListener('keydown', this.keyHandler);
    }
  }

  startTutorial(): void {
    if (this.isPlaying) return;
    
    this.isPlaying = true;
    this.tutorialComplete = false;
    this.currentLineIndex = -1;
    
    this.announceToScreenReader('Iniciando tutorial');
    this.cdr.detectChanges();
    
    this.playNextLine();
  }

  private playNextLine(): void {
    if (!this.isPlaying) return;
    
    this.currentLineIndex++;
    
    if (this.currentLineIndex >= this.tutorialLines.length) {
      this.endTutorial();
      return;
    }
    
    const line = this.tutorialLines[this.currentLineIndex];
    
    this.safeSpeak(line.text);
    this.cdr.detectChanges();
    
    this.tutorialTimer = setTimeout(() => {
      this.playNextLine();
    }, line.duration);
  }

  private safeSpeak(text: string): void {
    try {
      this.voiceInterfaceService.stopSpeaking();
      setTimeout(() => {
        this.voiceInterfaceService.speak(text);
      }, 100);
    } catch (e) {
      console.warn('Speech synthesis error:', e);
    }
  }

  stopTutorial(): void {
    if (this.tutorialTimer) {
      clearTimeout(this.tutorialTimer);
      this.tutorialTimer = null;
    }
    
    try {
      this.voiceInterfaceService.stopSpeaking();
    } catch (e) {}
    
    this.isPlaying = false;
    this.cdr.detectChanges();
  }

  skipTutorial(): void {
    this.stopTutorial();
    this.endTutorial();
  }

  private endTutorial(): void {
    this.isPlaying = false;
    this.tutorialComplete = true;
    
    try {
      this.voiceInterfaceService.stopSpeaking();
    } catch (e) {}
    
    this.announceToScreenReader('Tutorial terminado. Cargando la app.');
    this.cdr.detectChanges();
    
    setTimeout(() => {
      this.router.navigate(['/discover']);
    }, 2500);
  }

  private announceToScreenReader(message: string): void {
    try {
      this.accessibilityService.announce(message);
    } catch (e) {}
  }

  get currentLineText(): string {
    if (this.currentLineIndex >= 0 && this.currentLineIndex < this.tutorialLines.length) {
      return this.tutorialLines[this.currentLineIndex].text;
    }
    return '';
  }

  get progress(): number {
    if (this.tutorialLines.length === 0) return 0;
    return ((this.currentLineIndex + 1) / this.tutorialLines.length) * 100;
  }
}

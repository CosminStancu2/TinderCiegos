import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { AccessibilityService } from '../services/accessibility.service';
import { VoiceInterfaceService } from '../services/voice-interface.service';
import { 
  AccessibilityConfig,
  DEFAULT_ACCESSIBILITY_CONFIG 
} from '../config/accessibility.config';

@Component({
  selector: 'app-accessibility-settings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './accessibility-settings.html',
  styleUrls: ['./accessibility-settings.scss']
})
export class AccessibilitySettingsComponent implements OnInit, OnDestroy {
  config: AccessibilityConfig = DEFAULT_ACCESSIBILITY_CONFIG;
  isSaving = false;
  showTestVoice = false;
  testVoiceText = 'Esta es una prueba de la voz de la aplicación';
  
  private subscriptions: Subscription[] = [];

  constructor(
    private accessibilityService: AccessibilityService,
    private voiceInterfaceService: VoiceInterfaceService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadConfig();
    this.announceToScreenReader('Configuración de accesibilidad cargada');
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
    this.voiceInterfaceService.stopSpeaking();
  }

  private loadConfig(): void {
    this.accessibilityService.getConfig().subscribe(config => {
      this.config = { ...config };
    });
  }

  async saveConfig(): Promise<void> {
    this.isSaving = true;
    
    try {
      this.accessibilityService.updateConfig(this.config);
      this.announceToScreenReader('Configuración guardada');
      await this.testNotificationSound();
    } catch (error) {
      this.announceToScreenReader('Error guardando configuración');
    } finally {
      this.isSaving = false;
    }
  }

  async testNotificationSound(): Promise<void> {
    this.showTestVoice = true;
    this.announceToScreenReader('Reproduciendo prueba de voz');
    
    await this.voiceInterfaceService.speak(this.testVoiceText);
    
    setTimeout(() => {
      this.showTestVoice = false;
    }, 1000);
  }

  testVoiceSpeed(): void {
    this.voiceInterfaceService.setSpeechRate(this.config.voice.speed);
    this.voiceInterfaceService.speak('Probando velocidad de voz');
  }

  testHapticFeedback(): void {
    this.accessibilityService.provideHapticFeedback({
      pattern: [1, 0, 1],
      intensity: this.config.haptics.intensity,
      duration: 200
    });
    this.announceToScreenReader('Prueba de vibración');
  }

  toggleScreenReader(): void {
    this.config.screenReader.enabled = !this.config.screenReader.enabled;
    this.announceToScreenReader(
      this.config.screenReader.enabled 
        ? 'Lector de pantalla activado' 
        : 'Lector de pantalla desactivado'
    );
  }

  toggleVoice(): void {
    this.config.voice.enabled = !this.config.voice.enabled;
    this.announceToScreenReader(
      this.config.voice.enabled 
        ? 'Voz activada' 
        : 'Voz desactivada'
    );
  }

  toggleHaptics(): void {
    this.config.haptics.enabled = !this.config.haptics.enabled;
    this.announceToScreenReader(
      this.config.haptics.enabled 
        ? 'Vibración activada' 
        : 'Vibración desactivada'
    );
  }

  toggleHighContrast(): void {
    this.config.visual.highContrast = !this.config.visual.highContrast;
    this.announceToScreenReader(
      this.config.visual.highContrast 
        ? 'Modo alto contraste activado' 
        : 'Modo alto contraste desactivado'
    );
  }

  toggleLargeText(): void {
    this.config.visual.largeText = !this.config.visual.largeText;
    this.announceToScreenReader(
      this.config.visual.largeText 
        ? 'Texto grande activado' 
        : 'Texto grande desactivado'
    );
  }

  toggleReducedMotion(): void {
    this.config.visual.reducedMotion = !this.config.visual.reducedMotion;
    this.announceToScreenReader(
      this.config.visual.reducedMotion 
        ? 'Reducción de movimiento activada' 
        : 'Reducción de movimiento desactivada'
    );
  }

  goBack(): void {
    this.router.navigate(['/discover']);
  }

  resetToDefaults(): void {
    if (confirm('¿Restablecer configuración predeterminada?')) {
      this.config = { ...DEFAULT_ACCESSIBILITY_CONFIG };
      this.accessibilityService.updateConfig(this.config);
      this.announceToScreenReader('Configuración restablecida a valores predeterminados');
    }
  }

  get voiceSpeedLabel(): string {
    const speed = this.config.voice.speed;
    if (speed <= 0.7) return 'Muy lento';
    if (speed <= 0.9) return 'Lento';
    if (speed <= 1.1) return 'Normal';
    if (speed <= 1.3) return 'Rápido';
    return 'Muy rápido';
  }

  get voicePitchLabel(): string {
    const pitch = this.config.voice.pitch;
    if (pitch <= 0.7) return 'Muy bajo';
    if (pitch <= 0.9) return 'Bajo';
    if (pitch <= 1.1) return 'Normal';
    if (pitch <= 1.3) return 'Alto';
    return 'Muy alto';
  }

  openVoiceCommands(): void {
    this.router.navigate(['/voice-commands']);
    this.announceToScreenReader('Navegando a lista de comandos de voz');
  }

  private announceToScreenReader(message: string): void {
    this.accessibilityService.announce(message);
  }
}

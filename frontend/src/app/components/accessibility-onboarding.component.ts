import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { AccessibilityService } from '../services/accessibility.service';
import { VoiceInterfaceService } from '../services/voice-interface.service';

export interface TutorialStep {
  id: number;
  title: string;
  description: string;
  icon: string;
  action?: string;
}

@Component({
  selector: 'app-accessibility-onboarding',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './accessibility-onboarding.html',
  styleUrls: ['./accessibility-onboarding.scss']
})
export class AccessibilityOnboardingComponent implements OnInit, OnDestroy {
  currentStep = 0;
  totalSteps = 5;
  isTesting = false;
  testResult = '';
  microphonePermission = false;
  audioPlayback = false;
  
  tutorialSteps: TutorialStep[] = [
    {
      id: 1,
      title: 'Bienvenido a TinderCiegos',
      description: 'Esta aplicación está diseñada especialmente para personas con discapacidad visual. Te guiaremos paso a paso para configurar tu experiencia.',
      icon: 'welcome'
    },
    {
      id: 2,
      title: 'Comandos de Voz',
      description: 'Navega por la app usando tu voz. Di "Descubrir" para ver perfiles, "Matches" para ver tusmatches, o "Menú" para abrir la navegación.',
      icon: 'voice'
    },
    {
      id: 3,
      title: 'Atajos de Teclado',
      description: 'Usa Ctrl+1 a Ctrl+5 para ir rápidamente a cualquier sección. Ctrl+Shift+V activa el reconocimiento de voz.',
      icon: 'keyboard'
    },
    {
      id: 4,
      title: 'Prueba tu Micrófono',
      description: 'Necesitamos acceso a tu micrófono para los comandos de voz y mensajes de voz.',
      icon: 'mic',
      action: 'testMicrophone'
    },
    {
      id: 5,
      title: 'Prueba el Audio',
      description: 'Verifica que puedas escuchar los mensajes de voz y las descripciones de audio.',
      icon: 'audio',
      action: 'testAudio'
    }
  ];

  private subscriptions: Subscription[] = [];

  constructor(
    private accessibilityService: AccessibilityService,
    private voiceInterfaceService: VoiceInterfaceService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.announceCurrentStep();
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
    this.voiceInterfaceService.stopSpeaking();
  }

  get currentTutorialStep(): TutorialStep {
    return this.tutorialSteps[this.currentStep];
  }

  nextStep(): void {
    if (this.currentStep < this.totalSteps - 1) {
      this.currentStep++;
      this.announceCurrentStep();
    } else {
      this.completeOnboarding();
    }
  }

  previousStep(): void {
    if (this.currentStep > 0) {
      this.currentStep--;
      this.announceCurrentStep();
    }
  }

  async testMicrophone(): Promise<void> {
    this.isTesting = true;
    this.testResult = '';
    this.announceToScreenReader('Probando micrófono...');

    try {
      const hasPermission = await this.voiceInterfaceService.requestMicrophonePermission();
      this.microphonePermission = hasPermission;
      
      if (hasPermission) {
        this.testResult = 'success';
        this.announceToScreenReader('Micrófono funciona correctamente');
      } else {
        this.testResult = 'error';
        this.announceToScreenReader('No se pudo acceder al micrófono');
      }
    } catch (error) {
      this.testResult = 'error';
      this.announceToScreenReader('Error al probar micrófono');
    } finally {
      this.isTesting = false;
    }
  }

  async testAudio(): Promise<void> {
    this.isTesting = true;
    this.testResult = '';
    this.announceToScreenReader('Reproduciendo prueba de audio...');

    try {
      await this.voiceInterfaceService.speak('Esta es una prueba de audio. Si puedes escuchar esto, el audio funciona correctamente.');
      this.audioPlayback = true;
      this.testResult = 'success';
      
      setTimeout(() => {
        this.announceToScreenReader('Audio funciona correctamente');
        this.isTesting = false;
      }, 3000);
    } catch (error) {
      this.testResult = 'error';
      this.announceToScreenReader('Error al reproducir audio');
      this.isTesting = false;
    }
  }

  skipOnboarding(): void {
    this.completeOnboarding();
  }

  completeOnboarding(): void {
    localStorage.setItem('tinderciegos_onboarding_complete', 'true');
    this.announceToScreenReader('Tutorial completado. Bienvenido a TinderCiegos');
    this.router.navigate(['/discover']);
  }

  private announceCurrentStep(): void {
    const step = this.currentTutorialStep;
    const message = `Paso ${step.id} de ${this.totalSteps}. ${step.title}. ${step.description}`;
    this.accessibilityService.announce(message);
  }

  private announceToScreenReader(message: string): void {
    this.accessibilityService.announce(message);
  }

  getIconPath(icon: string): string {
    const icons: { [key: string]: string } = {
      'welcome': 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z',
      'voice': 'M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.91-3c-.49 0-.9.36-.98.85C16.52 14.2 14.47 16 12 16s-4.52-1.8-4.93-4.15c-.08-.49-.49-.85-.98-.85-.61 0-1.09.54-1 1.14.49 3 2.89 5.35 5.91 5.78V20c0 .55.45 1 1 1s1-.45 1-1v-2.08c3.02-.43 5.42-2.78 5.91-5.78.1-.6-.39-1.14-1-1.14z',
      'keyboard': 'M20 5H4c-1.1 0-1.99.9-1.99 2L2 17c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm-9 3h2v2h-2V8zm0 3h2v2h-2v-2zM8 8h2v2H8V8zm0 3h2v2H8v-2zm-1 2H5v-2h2v2zm0-3H5V8h2v2zm9 7H8v-2h8v2zm0-4h-2v-2h2v2zm0-3h-2V8h2v2zm3 3h-2v-2h2v2zm0-3h-2V8h2v2z',
      'mic': 'M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z',
      'audio': 'M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z'
    };
    return icons[icon] || '';
  }
}

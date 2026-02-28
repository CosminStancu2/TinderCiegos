import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export type SoundType = 
  | 'match'
  | 'newMessage'
  | 'error'
  | 'success'
  | 'like'
  | 'pass'
  | 'navigate'
  | 'voiceStart'
  | 'voiceEnd'
  | 'recording'
  | 'notification';

export interface SoundConfig {
  type: SoundType;
  src: string;
  volume: number;
  duration: number;
}

@Injectable({
  providedIn: 'root'
})
export class AudioFeedbackService {
  private audioContext: AudioContext | null = null;
  private soundsEnabled$ = new BehaviorSubject<boolean>(true);
  private volume$ = new BehaviorSubject<number>(0.7);
  private currentOscillator: OscillatorNode | null = null;

  private soundConfigs: SoundConfig[] = [
    { type: 'match', src: '', volume: 0.8, duration: 1500 },
    { type: 'newMessage', src: '', volume: 0.6, duration: 500 },
    { type: 'error', src: '', volume: 0.7, duration: 400 },
    { type: 'success', src: '', volume: 0.7, duration: 300 },
    { type: 'like', src: '', volume: 0.6, duration: 200 },
    { type: 'pass', src: '', volume: 0.5, duration: 150 },
    { type: 'navigate', src: '', volume: 0.4, duration: 100 },
    { type: 'voiceStart', src: '', volume: 0.6, duration: 200 },
    { type: 'voiceEnd', src: '', volume: 0.6, duration: 200 },
    { type: 'recording', src: '', volume: 0.7, duration: 1000 },
    { type: 'notification', src: '', volume: 0.6, duration: 600 }
  ];

  constructor() {
    this.initializeAudioContext();
  }

  get isEnabled(): Observable<boolean> {
    return this.soundsEnabled$.asObservable();
  }

  get currentVolume(): Observable<number> {
    return this.volume$.asObservable();
  }

  private initializeAudioContext(): void {
    try {
      window.AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      this.audioContext = new AudioContext();
    } catch (error) {
      console.warn('Web Audio API not supported');
    }
  }

  enableSounds(enabled: boolean): void {
    this.soundsEnabled$.next(enabled);
  }

  setVolume(volume: number): void {
    this.volume$.next(Math.max(0, Math.min(1, volume)));
  }

  async playSound(type: SoundType): Promise<void> {
    if (!this.soundsEnabled$.value || !this.audioContext) return;

    const config = this.soundConfigs.find(s => s.type === type);
    if (!config) return;

    const volume = config.volume * this.volume$.value;

    switch (type) {
      case 'match':
        this.playMatchSound(volume);
        break;
      case 'newMessage':
        this.playNotificationSound(volume);
        break;
      case 'error':
        this.playErrorSound(volume);
        break;
      case 'success':
        this.playSuccessSound(volume);
        break;
      case 'like':
        this.playLikeSound(volume);
        break;
      case 'pass':
        this.playPassSound(volume);
        break;
      case 'navigate':
        this.playNavigateSound(volume);
        break;
      case 'voiceStart':
        this.playVoiceStartSound(volume);
        break;
      case 'voiceEnd':
        this.playVoiceEndSound(volume);
        break;
      case 'recording':
        this.playRecordingSound(volume);
        break;
      case 'notification':
        this.playNotificationSound(volume);
        break;
    }
  }

  private playTone(frequency: number, duration: number, volume: number, type: OscillatorType = 'sine'): void {
    if (!this.audioContext) return;

    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);

    oscillator.frequency.value = frequency;
    oscillator.type = type;

    gainNode.gain.setValueAtTime(volume, this.audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration / 1000);

    oscillator.start(this.audioContext.currentTime);
    oscillator.stop(this.audioContext.currentTime + duration / 1000);
  }

  private playMatchSound(volume: number): void {
    const notes = [523.25, 659.25, 783.99, 1046.50];
    notes.forEach((freq, i) => {
      setTimeout(() => {
        this.playTone(freq, 300, volume);
      }, i * 200);
    });
  }

  private playNotificationSound(volume: number): void {
    this.playTone(880, 150, volume);
    setTimeout(() => {
      this.playTone(1100, 150, volume);
    }, 150);
  }

  private playErrorSound(volume: number): void {
    this.playTone(200, 400, volume, 'sawtooth');
  }

  private playSuccessSound(volume: number): void {
    this.playTone(523.25, 150, volume);
    setTimeout(() => {
      this.playTone(659.25, 150, volume);
    }, 100);
  }

  private playLikeSound(volume: number): void {
    this.playTone(523.25, 100, volume);
  }

  private playPassSound(volume: number): void {
    this.playTone(200, 80, volume * 0.5);
  }

  private playNavigateSound(volume: number): void {
    this.playTone(440, 50, volume * 0.3);
  }

  private playVoiceStartSound(volume: number): void {
    this.playTone(600, 100, volume);
    setTimeout(() => {
      this.playTone(800, 100, volume);
    }, 100);
  }

  private playVoiceEndSound(volume: number): void {
    this.playTone(800, 100, volume);
    setTimeout(() => {
      this.playTone(600, 100, volume);
    }, 100);
  }

  private playRecordingSound(volume: number): void {
    if (!this.audioContext) return;

    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);

    oscillator.frequency.value = 440;
    oscillator.type = 'sine';

    gainNode.gain.setValueAtTime(volume * 0.3, this.audioContext.currentTime);
    gainNode.gain.setValueAtTime(0, this.audioContext.currentTime + 0.5);

    oscillator.start(this.audioContext.currentTime);
    oscillator.stop(this.audioContext.currentTime + 500);
  }

  playPositionalIndicator(position: number, total: number, direction: 'left' | 'right'): void {
    if (!this.soundsEnabled$.value) return;

    const volume = this.volume$.value * 0.5;
    const baseFreq = direction === 'right' ? 440 : 330;
    const freq = baseFreq + (position / total) * 220;

    this.playTone(freq, 80, volume);
  }

  playSwipeDirection(direction: 'left' | 'right'): void {
    if (!this.soundsEnabled$.value) return;

    const volume = this.volume$.value * 0.6;

    if (direction === 'right') {
      this.playTone(440, 100, volume);
      setTimeout(() => this.playTone(550, 100, volume), 80);
    } else {
      this.playTone(330, 100, volume);
      setTimeout(() => this.playTone(275, 100, volume), 80);
    }
  }

  async playConfirmationPrompt(action: string): Promise<void> {
    const actionDescriptions: { [key: string]: string } = {
      'like': 'Dar like a',
      'superLike': 'Enviar super like a',
      'pass': 'Pasar a',
      'sendMessage': 'Enviar mensaje a',
      'delete': 'Eliminar'
    };

    const description = actionDescriptions[action] || action;
    
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(`${description}. Confirma con "Sí" o cancela con "No"`);
      utterance.lang = 'es-ES';
      utterance.rate = 0.9;
      window.speechSynthesis.speak(utterance);
    }
  }

  stopAllSounds(): void {
    if (this.currentOscillator) {
      this.currentOscillator.stop();
      this.currentOscillator = null;
    }

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }
}

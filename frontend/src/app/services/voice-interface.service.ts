import { Injectable } from '@angular/core';
import { Subject, Observable, BehaviorSubject } from 'rxjs';

export interface VoiceCommand {
  id: string;
  action: string;
  parameters?: any;
  originalPhrase: string;
  confidence?: number;
}

export interface AudioProcessingOptions {
  language: string;
  model: string;
  sampleRate: number;
  channels: number;
}

@Injectable({
  providedIn: 'root'
})
export class VoiceInterfaceService {
  private isRecording$ = new BehaviorSubject<boolean>(false);
  private isProcessing$ = new BehaviorSubject<boolean>(false);
  private commandRecognized$ = new Subject<VoiceCommand>();
  private audioLevel$ = new Subject<number>();
  private error$ = new Subject<string>();
  private isListening$ = new BehaviorSubject<boolean>(false);
  private isContinuousMode$ = new BehaviorSubject<boolean>(false);

  private mediaRecorder: MediaRecorder | null = null;
  private audioChunks: Blob[] = [];
  private stream: MediaStream | null = null;
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private continuousRecognition: any = null;

  constructor() {
    this.initializeAudioContext();
  }

  // Observables
  get isRecording(): Observable<boolean> {
    return this.isRecording$.asObservable();
  }

  get isProcessing(): Observable<boolean> {
    return this.isProcessing$.asObservable();
  }

  get isListening(): Observable<boolean> {
    return this.isListening$.asObservable();
  }

  get commandRecognized(): Observable<VoiceCommand> {
    return this.commandRecognized$.asObservable();
  }

  get audioLevel(): Observable<number> {
    return this.audioLevel$.asObservable();
  }

  get error(): Observable<string> {
    return this.error$.asObservable();
  }

  get isContinuousMode(): Observable<boolean> {
    return this.isContinuousMode$.asObservable();
  }

  // Continuous Mode Control
  toggleContinuousMode(): void {
    const currentMode = this.isContinuousMode$.value;
    this.isContinuousMode$.next(!currentMode);
    
    if (!currentMode) {
      this.startContinuousListening();
    } else {
      this.stopContinuousListening();
    }
  }

  private startContinuousListening(): void {
    if (('SpeechRecognition' in window) || ('webkitSpeechRecognition' in window)) {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      this.continuousRecognition = new SpeechRecognition();
      
      this.continuousRecognition.continuous = true;
      this.continuousRecognition.interimResults = true;
      this.continuousRecognition.lang = 'es-ES';

      this.continuousRecognition.onresult = (event: any) => {
        const result = event.results[event.results.length - 1];
        if (result.isFinal) {
          const command = result[0].transcript.toLowerCase();
          const action = this.parseCommand(command);
          const voiceCommand: VoiceCommand = {
            id: Date.now().toString(),
            action: action,
            originalPhrase: result[0].transcript,
            confidence: result[0].confidence
          };
          this.commandRecognized$.next(voiceCommand);
        }
      };

      this.continuousRecognition.onerror = (event: any) => {
        console.error('Continuous recognition error:', event.error);
        if (event.error !== 'no-speech') {
          this.error$.next('Error en modo continuo');
        }
      };

      this.continuousRecognition.onend = () => {
        if (this.isContinuousMode$.value) {
          try {
            this.continuousRecognition.start();
          } catch (e) {
            console.error('Error restarting continuous recognition:', e);
          }
        }
      };

      try {
        this.continuousRecognition.start();
        this.isListening$.next(true);
      } catch (e) {
        console.error('Error starting continuous recognition:', e);
      }
    }
  }

  private stopContinuousListening(): void {
    if (this.continuousRecognition) {
      this.continuousRecognition.stop();
      this.continuousRecognition = null;
    }
    this.isListening$.next(false);
  }

  // Recording Control
  async startRecording(): Promise<void> {
    try {
      if (!this.stream) {
        this.stream = await navigator.mediaDevices.getUserMedia({ 
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
            sampleRate: 16000
          } 
        });
      }

      this.setupAudioMonitoring();
      this.mediaRecorder = new MediaRecorder(this.stream, {
        mimeType: 'audio/webm;codecs=opus'
      });

      this.audioChunks = [];
      
      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.audioChunks.push(event.data);
        }
      };

      this.mediaRecorder.onstop = () => {
        this.processAudio();
      };

      this.mediaRecorder.start(100); // Collect data every 100ms
      this.isRecording$.next(true);

    } catch (error) {
      console.error('Error starting recording:', error);
      this.error$.next('No se pudo acceder al micrófono. Por favor, verifica los permisos.');
    }
  }

  stopRecording(): void {
    if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
      this.mediaRecorder.stop();
      this.isRecording$.next(false);
      this.stopAudioMonitoring();
    }
  }

  cancelRecording(): void {
    if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
      this.mediaRecorder.stop();
      this.audioChunks = [];
      this.isRecording$.next(false);
      this.stopAudioMonitoring();
    }
  }

  // Audio Processing
  private async processAudio(): Promise<void> {
    if (this.audioChunks.length === 0) return;

    this.isProcessing$.next(true);
    
    try {
      const audioBlob = new Blob(this.audioChunks, { type: 'audio/webm;codecs=opus' });
      const audioBuffer = await this.blobToArrayBuffer(audioBlob);
      
      // Convert to WAV format for backend processing
      const wavBlob = this.audioBufferToWav(audioBuffer);
      
      // Send to backend for speech recognition
      const command = await this.sendToSpeechRecognition(wavBlob);
      
      if (command) {
        this.commandRecognized$.next(command);
      }

    } catch (error) {
      console.error('Error processing audio:', error);
      this.error$.next('Error procesando el audio. Intenta de nuevo.');
    } finally {
      this.isProcessing$.next(false);
      this.audioChunks = [];
    }
  }

  private async sendToSpeechRecognition(audioBlob: Blob): Promise<VoiceCommand | null> {
    try {
      const formData = new FormData();
      formData.append('audio', audioBlob, 'recording.webm');
      formData.append('language', 'es-ES');
      formData.append('model', 'command_and_search');

      const response = await fetch('/api/voice/recognize', {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        throw new Error('Speech recognition failed');
      }

      const result = await response.json();
      
      if (result.success && result.transcript) {
        return {
          id: Date.now().toString(),
          action: this.parseCommand(result.transcript),
          originalPhrase: result.transcript,
          confidence: result.confidence
        };
      }

      return null;

    } catch (error) {
      console.error('Speech recognition error:', error);
      this.error$.next('Error en el reconocimiento de voz');
      return null;
    }
  }

  private parseCommand(transcript: string): string {
    const text = transcript.toLowerCase().trim();
    const words = text.split(/\s+/);
    
    const commands: { phrase: string; action: string; priority: number }[] = [
      // ===== DESCUBRIR PERFILES =====
      { phrase: 'no me gusta', action: 'passProfile', priority: 100 },
      { phrase: 'no me interesa', action: 'passProfile', priority: 100 },
      { phrase: 'si me gusta', action: 'likeProfile', priority: 99 },
      { phrase: 'sí me gusta', action: 'likeProfile', priority: 99 },
      { phrase: 'dar like', action: 'likeProfile', priority: 98 },
      { phrase: 'me gusta', action: 'likeProfile', priority: 95 },
      { phrase: 'super like', action: 'superLike', priority: 97 },
      { phrase: 'superlike', action: 'superLike', priority: 97 },
      { phrase: 'me gusta mucho', action: 'superLike', priority: 96 },
      { phrase: 'pasar perfil', action: 'passProfile', priority: 95 },
      { phrase: 'pasar', action: 'passProfile', priority: 50 },

      // ===== NAVEGACIÓN =====
      { phrase: 'ir a información', action: 'navigateBasic', priority: 90 },
      { phrase: 'ir a基本信息', action: 'navigateBasic', priority: 90 },
      { phrase: 'ir a datos', action: 'navigateBasic', priority: 90 },
      { phrase: 'ir a voz', action: 'navigateVoiceSection', priority: 90 },
      { phrase: 'ir a perfil de voz', action: 'navigateVoiceSection', priority: 90 },
      { phrase: 'ir a accesibilidad', action: 'navigateAccessibility', priority: 90 },
      { phrase: 'ir a configuración', action: 'navigateAccessibility', priority: 90 },
      { phrase: 'siguiente perfil', action: 'navigateNext', priority: 95 },
      { phrase: 'perfil siguiente', action: 'navigateNext', priority: 95 },
      { phrase: 'perfil anterior', action: 'navigatePrevious', priority: 95 },
      { phrase: 'menú principal', action: 'openMenu', priority: 90 },
      { phrase: 'ir a inicio', action: 'goHome', priority: 90 },
      { phrase: 'ir a descubrir', action: 'navigateDiscover', priority: 90 },
      { phrase: 'ir a matches', action: 'navigateMatches', priority: 90 },
      { phrase: 'ir a mensajes', action: 'navigateMatches', priority: 90 },
      { phrase: 'ir a perfil', action: 'navigateProfile', priority: 90 },
      { phrase: 'ir a voz', action: 'navigateVoice', priority: 90 },
      { phrase: 'ir a configuración', action: 'navigateSettings', priority: 90 },
      { phrase: 'siguiente', action: 'navigateNext', priority: 50 },
      { phrase: 'anterior', action: 'navigatePrevious', priority: 50 },
      { phrase: 'atrás', action: 'navigatePrevious', priority: 50 },
      { phrase: 'volver', action: 'goBack', priority: 60 },
      { phrase: 'menú', action: 'openMenu', priority: 50 },
      { phrase: 'inicio', action: 'goHome', priority: 50 },

      // ===== PERFIL =====
      { phrase: 'perfil completo', action: 'readFullProfile', priority: 85 },
      { phrase: 'leer todo', action: 'readFullProfile', priority: 85 },
      { phrase: 'descripción del perfil', action: 'describeProfile', priority: 85 },
      { phrase: 'describir perfil', action: 'describeProfile', priority: 85 },
      { phrase: 'leer perfil', action: 'describeProfile', priority: 85 },
      { phrase: 'describir', action: 'describeProfile', priority: 40 },
      { phrase: 'cuál es su edad', action: 'getAge', priority: 70 },
      { phrase: 'qué edad tiene', action: 'getAge', priority: 70 },
      { phrase: 'edad', action: 'getAge', priority: 40 },
      { phrase: 'ubicación', action: 'getLocation', priority: 40 },
      { phrase: 'dónde está', action: 'getLocation', priority: 70 },
      { phrase: 'bio', action: 'getBio', priority: 40 },
      { phrase: 'biografía', action: 'getBio', priority: 50 },
      { phrase: 'guardar perfil', action: 'saveProfile', priority: 85 },
      { phrase: 'guardar', action: 'saveProfile', priority: 50 },
      { phrase: 'cerrar perfil', action: 'closeProfile', priority: 85 },
      { phrase: 'cerrar', action: 'closeProfile', priority: 50 },

      // ===== MENSAJES DE VOZ =====
      { phrase: 'enviar mensaje de voz', action: 'startVoiceMessage', priority: 90 },
      { phrase: 'grabar mensaje de voz', action: 'startVoiceMessage', priority: 90 },
      { phrase: 'grabar mensaje', action: 'startVoiceMessage', priority: 80 },
      { phrase: 'mensaje de voz', action: 'startVoiceMessage', priority: 70 },
      { phrase: 'dejar de grabar', action: 'stopRecording', priority: 85 },
      { phrase: 'detener grabación', action: 'stopRecording', priority: 85 },

      // ===== CHAT =====
      { phrase: 'leer últimos mensajes', action: 'readRecentMessages', priority: 85 },
      { phrase: 'leer últimos', action: 'readRecentMessages', priority: 85 },
      { phrase: 'leer mensajes', action: 'readMessages', priority: 80 },
      { phrase: 'mensaje nuevo', action: 'newMessage', priority: 80 },
      { phrase: 'abrir chat', action: 'openChat', priority: 85 },
      { phrase: 'abrir conversación', action: 'openChat', priority: 85 },

      // ===== AUDIO =====
      { phrase: 'reproducir descripción', action: 'playDescription', priority: 85 },
      { phrase: 'escuchar descripción', action: 'playDescription', priority: 85 },
      { phrase: 'reproducir voz', action: 'playVoiceBio', priority: 85 },
      { phrase: 'escuchar voz', action: 'playVoiceBio', priority: 85 },
      { phrase: 'reproducir bio', action: 'playVoiceBio', priority: 85 },
      { phrase: 'escuchar bio', action: 'playVoiceBio', priority: 85 },
      { phrase: 'detener audio', action: 'stopAudio', priority: 80 },
      { phrase: 'parar audio', action: 'stopAudio', priority: 80 },
      { phrase: 'silenciar', action: 'stopAudio', priority: 70 },

      // ===== VOLUMEN =====
      { phrase: 'subir volumen', action: 'volumeUp', priority: 85 },
      { phrase: 'bajar volumen', action: 'volumeDown', priority: 85 },

      // ===== CONFIGURACIÓN =====
      { phrase: 'configuración de accesibilidad', action: 'openAccessibilitySettings', priority: 85 },
      { phrase: 'configurar voz', action: 'configureVoice', priority: 80 },
      { phrase: 'cambiar velocidad', action: 'changeSpeed', priority: 80 },
      { phrase: 'accesibilidad', action: 'openAccessibilitySettings', priority: 70 },
      { phrase: 'configuración', action: 'openAccessibilitySettings', priority: 60 },

      // ===== AYUDA =====
      { phrase: 'comandos disponibles', action: 'getHelp', priority: 85 },
      { phrase: 'qué puedo decir', action: 'getHelp', priority: 85 },
      { phrase: 'ayúdame', action: 'getHelp', priority: 80 },
      { phrase: 'ayuda', action: 'getHelp', priority: 70 },

      // ===== CONFIRMACIÓN =====
      { phrase: 'confirmar', action: 'confirmAction', priority: 80 },
      { phrase: 'sí', action: 'confirmAction', priority: 75 },
      { phrase: 'vale', action: 'confirmAction', priority: 70 },
      { phrase: 'ok', action: 'confirmAction', priority: 70 },
      { phrase: 'de acuerdo', action: 'confirmAction', priority: 75 },
      { phrase: 'cancelar', action: 'cancelAction', priority: 80 },
      { phrase: 'no', action: 'cancelAction', priority: 70 },

      // ===== INFORMACIÓN =====
      { phrase: 'dónde estoy', action: 'getCurrentPosition', priority: 85 },
      { phrase: 'cuántos perfiles', action: 'getProfilesCount', priority: 80 },
      { phrase: 'cuántos quedan', action: 'getRemainingProfiles', priority: 80 },

      // ===== GRABAR =====
      { phrase: 'grabar', action: 'startRecording', priority: 30 },
      { phrase: 'grabar mi voz', action: 'startVoiceRecording', priority: 85 },
      { phrase: 'grabar voz', action: 'startVoiceRecording', priority: 80 },
      { phrase: 'grabar perfil de voz', action: 'startVoiceRecording', priority: 90 },
      { phrase: 'dejar de grabar', action: 'stopVoiceRecording', priority: 85 },
      { phrase: 'detener grabación', action: 'stopVoiceRecording', priority: 85 },
      { phrase: 'stop recording', action: 'stopVoiceRecording', priority: 30 },
      { phrase: 'start recording', action: 'startVoiceRecording', priority: 30 },
    ];

    // Ordenar por prioridad (mayor primero)
    commands.sort((a, b) => b.priority - a.priority);

    // Buscar coincidencia - preferir coincidencias más largas
    let bestMatch: { phrase: string; action: string; length: number } | null = null;

    for (const cmd of commands) {
      if (text.includes(cmd.phrase)) {
        if (!bestMatch || cmd.phrase.length > bestMatch.length) {
          bestMatch = { phrase: cmd.phrase, action: cmd.action, length: cmd.phrase.length };
        }
      }
    }

    if (bestMatch) {
      return bestMatch.action;
    }

    // Fallback: buscar por palabras individuales
    const word = words[words.length - 1] || text;
    
    if (word.includes('seleccionar') || word.includes('aceptar')) return 'select';
    if (word.includes('eliminar') || word.includes('borrar')) return 'deleteAction';
    if (word.includes('enviar')) return 'sendMessage';
    if (word.includes('escribir')) return 'writeMessage';
    if (word.includes('llamar')) return 'startCall';
    if (word.includes('colgar')) return 'endCall';
    if (word === 'sí' || word === 'si') return 'confirmAction';

    // Comandos para tests
    if (text.includes('like')) return 'likeProfile';
    if (text.includes('enviar')) return 'sendMessage';

    return 'unknown';
  }

  // Audio Monitoring
  private initializeAudioContext(): void {
    try {
      window.AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      this.audioContext = new AudioContext();
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 256;
    } catch (error) {
      console.error('Web Audio API not supported:', error);
    }
  }

  private setupAudioMonitoring(): void {
    if (!this.stream || !this.audioContext || !this.analyser) return;

    const source = this.audioContext.createMediaStreamSource(this.stream);
    source.connect(this.analyser);

    const bufferLength = this.analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const monitorAudio = () => {
      if (!this.isRecording$.value || !this.analyser) return;

      this.analyser.getByteFrequencyData(dataArray);
      const average = dataArray.reduce((sum, value) => sum + value, 0) / bufferLength;
      const normalizedLevel = Math.min(100, (average / 128) * 100);
      
      this.audioLevel$.next(normalizedLevel);

      requestAnimationFrame(monitorAudio);
    };

    monitorAudio();
  }

  private stopAudioMonitoring(): void {
    this.audioLevel$.next(0);
  }

  // Audio Utilities
  private async blobToArrayBuffer(blob: Blob): Promise<ArrayBuffer> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = reject;
      reader.readAsArrayBuffer(blob);
    });
  }

  private audioBufferToWav(audioBuffer: ArrayBuffer): Blob {
    // This is a simplified version - in production use a proper audio conversion library
    // For now, return the original blob as the backend will handle conversion
    return new Blob([audioBuffer], { type: 'audio/wav' });
  }

  // Voice Profile Recording
  async recordVoiceProfile(duration: number = 30): Promise<Blob | null> {
    return new Promise(async (resolve, reject) => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
            sampleRate: 16000
          } 
        });

        const mediaRecorder = new MediaRecorder(stream, {
          mimeType: 'audio/webm;codecs=opus'
        });

        const chunks: Blob[] = [];

        mediaRecorder.ondataavailable = (event) => {
          if (event.data.size > 0) {
            chunks.push(event.data);
          }
        };

        mediaRecorder.onstop = () => {
          const blob = new Blob(chunks, { type: 'audio/webm;codecs=opus' });
          stream.getTracks().forEach(track => track.stop());
          resolve(blob);
        };

        mediaRecorder.start();
        this.isRecording$.next(true);

        // Auto-stop after specified duration
        setTimeout(() => {
          if (mediaRecorder.state === 'recording') {
            mediaRecorder.stop();
            this.isRecording$.next(false);
          }
        }, duration * 1000);

      } catch (error) {
        reject(error);
      }
    });
  }

  // Audio Playback
  async playAudio(audioUrl: string): Promise<void> {
    try {
      const audio = new Audio(audioUrl);
      await audio.play();
    } catch (error) {
      console.error('Error playing audio:', error);
      this.error$.next('Error reproduciendo el audio');
    }
  }

  stopAllAudio(): void {
    // Stop all audio elements
    const audios = document.querySelectorAll('audio');
    audios.forEach(audio => {
      audio.pause();
      audio.currentTime = 0;
    });

    // Cancel any ongoing speech synthesis
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  // Cleanup
  cleanup(): void {
    this.cancelRecording();
    
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }

    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
  }

  // Permissions
  async checkMicrophonePermission(): Promise<PermissionState> {
    try {
      const permission = await navigator.permissions.query({ name: 'microphone' as PermissionName });
      return permission.state;
    } catch (error) {
      // Fallback for browsers that don't support permissions API
      return 'prompt';
    }
  }

  async requestMicrophonePermission(): Promise<boolean> {
    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });
      return true;
    } catch (error) {
      return false;
    }
  }

  // Text-to-Speech
  private speechSynthesis: SpeechSynthesis | null = null;
  private speechRate = 1.0;
  private speechVolume = 1.0;
  private speechVoice: SpeechSynthesisVoice | null = null;

  async speak(text: string, lang = 'es-ES'): Promise<void> {
    if (!('speechSynthesis' in window)) {
      return;
    }

    try {
      if (this.speechSynthesis && this.speechSynthesis.speaking) {
        this.speechSynthesis.cancel();
      }
      
      await new Promise(resolve => setTimeout(resolve, 50));
      
      this.speechSynthesis = window.speechSynthesis;
      
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      utterance.rate = this.speechRate;
      utterance.volume = this.speechVolume;

      if (this.speechVoice) {
        utterance.voice = this.speechVoice;
      } else {
        const voices = this.speechSynthesis.getVoices();
        const spanishVoice = voices.find(v => v.lang.startsWith('es'));
        if (spanishVoice) {
          utterance.voice = spanishVoice;
        }
      }

      utterance.onerror = (event) => {
        if (event.error !== 'canceled' && event.error !== 'interrupted') {
          console.warn('Speech synthesis error:', event.error);
        }
      };

      utterance.onend = () => {};
      
      utterance.onstart = () => {};

      this.speechSynthesis.speak(utterance);
    } catch (error) {
      console.warn('Error speaking:', error);
    }
  }

  setSpeechRate(rate: number): void {
    this.speechRate = Math.max(0.5, Math.min(2.0, rate));
  }

  setVolume(volume: number): void {
    this.speechVolume = Math.max(0, Math.min(1, volume));
  }

  setVoice(voiceName: string): void {
    if (!('speechSynthesis' in window)) return;
    
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find(v => v.name === voiceName);
    if (voice) {
      this.speechVoice = voice;
    }
  }

  stopSpeaking(): void {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }
}
import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { VoiceInterfaceService } from '../services/voice-interface.service';
import { AccessibilityService } from '../services/accessibility.service';

@Component({
  selector: 'app-voice-profile-recorder',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './voice-profile-recorder.html',
  styleUrls: ['./voice-profile-recorder.scss']
})
export class VoiceProfileRecorderComponent {
  @Input() isVisible = false;
  @Output() closeRecorder = new EventEmitter<void>();
  @Output() recordingCompleted = new EventEmitter<Blob>();

  // Recording State
  isRecording = false;
  isProcessing = false;
  recordingDuration = 0;
  recordingProgress = 0;
  
  // Audio Analysis
  audioLevel = 0;
  frequencyData: number[] = new Array(32).fill(0);
  
  // Recording Configuration
  maxDuration = 120; // 2 minutes max
  minDuration = 5; // 5 seconds min
  sampleRate = 16000;
  
  // Timer
  recordingInterval: any;

  constructor(
    private voiceInterfaceService: VoiceInterfaceService,
    private accessibilityService: AccessibilityService
  ) {}

  ngOnInit(): void {
    this.setupVoiceInterface();
    if (this.isVisible) {
      this.announceToScreenReader('Grabador de perfil de voz activado');
    }
  }

  ngOnDestroy(): void {
    this.stopRecording();
    if (this.recordingInterval) {
      clearInterval(this.recordingInterval);
    }
    this.voiceInterfaceService.cleanup();
  }

  ngOnChanges(changes: any): void {
    if (changes.isVisible?.currentValue && !changes.isVisible.previousValue) {
      this.announceToScreenReader('Grabador de perfil de voz activado');
    }
  }

  // Start/Stop recording
  async toggleRecording(): Promise<void> {
    if (this.isRecording) {
      this.stopRecording();
    } else {
      await this.startRecording();
    }
  }

  // Start recording
  async startRecording(): Promise<void> {
    try {
      this.isRecording = true;
      this.recordingDuration = 0;
      this.recordingProgress = 0;
      this.announceToScreenReader('Iniciando grabación de perfil de voz');

      // Start duration counter
      this.recordingInterval = setInterval(() => {
        this.recordingDuration++;
        this.recordingProgress = (this.recordingDuration / this.maxDuration) * 100;
        
        // Announce progress milestones
        if (this.recordingDuration % 30 === 0) {
          this.announceTimeRemaining();
        }
        
        // Auto-stop when reaching max duration
        if (this.recordingDuration >= this.maxDuration) {
          this.announceToScreenReader('Duración máxima alcanzada');
          this.stopRecording();
        }
      }, 1000);

      // Start actual recording
      const voiceBlob = await this.voiceInterfaceService.recordVoiceProfile(this.maxDuration);
      
      // Clean up timer
      if (this.recordingInterval) {
        clearInterval(this.recordingInterval);
      }

      // Check minimum duration
      if (this.recordingDuration < this.minDuration) {
        this.announceToScreenReader('La grabación es demasiado corta. Mínimo 5 segundos.');
        return;
      }

      // Process the recording
      if (voiceBlob) {
        this.processRecording(voiceBlob);
      }
    } catch (error) {
      console.error('Error starting recording:', error);
      this.handleError('Error al iniciar grabación');
      this.isRecording = false;
    }
  }

  // Stop recording
  stopRecording(): void {
    if (this.recordingInterval) {
      clearInterval(this.recordingInterval);
    }

    if (this.isRecording) {
      this.isRecording = false;
      this.voiceInterfaceService.cancelRecording();
      this.announceToScreenReader('Grabación detenida');
    }
  }

  // Process recording
  private async processRecording(audioBlob: Blob): Promise<void> {
    if (!audioBlob) {
      this.handleError('No se pudo grabar audio');
      return;
    }

    this.isProcessing = true;
    this.announceToScreenReader('Procesando grabación de voz...');

    try {
      // Simulate voice analysis (in real app, this would call backend)
      await this.simulateVoiceAnalysis(audioBlob);
      
      this.recordingCompleted.emit(audioBlob);
      this.announceToScreenReader('¡Perfil de voz grabado exitosamente!');
      
      // Auto-close after successful recording
      setTimeout(() => {
        this.close();
      }, 2000);
    } catch (error) {
      this.handleError('Error procesando grabación');
    } finally {
      this.isProcessing = false;
      this.recordingDuration = 0;
      this.recordingProgress = 0;
    }
  }

  // Simulate voice analysis (placeholder for backend processing)
  private async simulateVoiceAnalysis(audioBlob: Blob): Promise<void> {
    // Simulate processing time
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Simulate audio level analysis
    this.analyzeAudioLevels(audioBlob);
  }

  // Analyze audio levels for visualization
  private analyzeAudioLevels(audioBlob: Blob): void {
    const audioContext = new (window as any).AudioContext();
    const reader = new FileReader();

    reader.onload = () => {
      audioContext.decodeAudioData(reader.result as ArrayBuffer, (buffer: any) => {
        // Analyze the audio buffer for visualization
        this.updateFrequencyData(buffer);
      });
    };

    reader.readAsArrayBuffer(audioBlob);
  }

  // Update frequency data for visualization
  private updateFrequencyData(audioBuffer: any): void {
    const channelData = audioBuffer.getChannelData(0);
    const bufferSize = channelData.length;
    const sampleRate = audioBuffer.sampleRate;
    
    // Simple frequency analysis
    const bands = 32;
    const samplesPerBand = Math.floor(bufferSize / bands);
    
    for (let i = 0; i < bands; i++) {
      let sum = 0;
      for (let j = 0; j < samplesPerBand; j++) {
        const index = i * samplesPerBand + j;
        if (index < bufferSize) {
          sum += Math.abs(channelData[index]);
        }
      }
      this.frequencyData[i] = sum / samplesPerBand;
    }
  }

  // Cancel recording
  cancelRecording(): void {
    this.stopRecording();
    this.announceToScreenReader('Grabación cancelada');
    setTimeout(() => {
      this.close();
    }, 500);
  }

  // Close recorder
  close(): void {
    this.closeRecorder.emit();
  }

  // Setup voice interface
  private setupVoiceInterface(): void {
    // Monitor audio levels
    this.voiceInterfaceService.audioLevel.subscribe(level => {
      this.audioLevel = level;
    });

    // Listen for voice commands
    this.voiceInterfaceService.commandRecognized.subscribe(command => {
      this.handleVoiceCommand(command);
    });

    // Handle errors
    this.voiceInterfaceService.error.subscribe(error => {
      this.handleError(error);
    });
  }

  // Handle voice commands
  private handleVoiceCommand(command: any): void {
    switch (command.action) {
      case 'startRecording':
        if (!this.isRecording) {
          this.toggleRecording();
        }
        break;
      
      case 'stopRecording':
        if (this.isRecording) {
          this.toggleRecording();
        }
        break;
      
      case 'cancelRecording':
        this.cancelRecording();
        break;
      
      case 'closeRecorder':
        this.close();
        break;
      
      default:
        // For other commands, announce they're not available in this context
        this.announceToScreenReader('Comando no disponible en grabador de voz');
    }
  }

  // Utility methods
  formatTime(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  }

  formatTimeRemaining(): string {
    const remaining = this.maxDuration - this.recordingDuration;
    const minutes = Math.floor(remaining / 60);
    const seconds = remaining % 60;
    
    if (minutes > 0) {
      return `${minutes} minuto${minutes !== 1 ? 's' : ''} y ${seconds} segundo${seconds !== 1 ? 's' : ''} restantes`;
    } else {
      return `${seconds} segundo${seconds !== 1 ? 's' : ''} restantes`;
    }
  }

  getRecordingStatus(): string {
    if (this.isProcessing) return 'Procesando';
    if (this.isRecording) return 'Grabando';
    return 'Listo';
  }

  private announceTimeRemaining(): void {
    if (this.isRecording) {
      this.announceToScreenReader(this.formatTimeRemaining());
    }
  }

  // Track by functions for ngFor
  trackByBarIndex(index: number, bar: number): number {
    return index;
  }

  // Announce command for accessibility
  announceCommand(command: string): void {
    this.announceToScreenReader(`Comando: ${command}`);
  }

  // Announce to screen reader
  private announceToScreenReader(message: string): void {
    this.accessibilityService.announce(message);
  }

  // Handle error
  private handleError(error: string): void {
    this.announceToScreenReader(`Error: ${error}`);
    console.error(error);
  }

  // Get bar height for visualization
  getBarHeight(value: number): number {
    const max = Math.max(...this.frequencyData);
    return max > 0 ? (value / max) * 100 : 0;
  }

  // Math access for templates
  get Math(): typeof Math {
    return Math;
  }
}
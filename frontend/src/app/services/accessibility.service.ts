import { Injectable } from '@angular/core';
import { Subject, BehaviorSubject, Observable } from 'rxjs';
import { 
  AccessibilityConfig, 
  DEFAULT_ACCESSIBILITY_CONFIG, 
  VoiceCommand, 
  DEFAULT_VOICE_COMMANDS,
  SCREEN_READER_MESSAGES,
  HapticPattern
} from '../config/accessibility.config';

@Injectable({
  providedIn: 'root'
})
export class AccessibilityService {
  private config$ = new BehaviorSubject<AccessibilityConfig>(DEFAULT_ACCESSIBILITY_CONFIG);
  private voiceCommands$ = new BehaviorSubject<VoiceCommand[]>(DEFAULT_VOICE_COMMANDS);
  private screenReaderAnnouncements$ = new Subject<string>();
  private hapticFeedback$ = new Subject<HapticPattern>();

  // Speech Recognition
  private recognition: any = null;
  private isListening$ = new BehaviorSubject<boolean>(false);

  // Speech Synthesis
  private synthesis: SpeechSynthesis;
  private voices$ = new BehaviorSubject<SpeechSynthesisVoice[]>([]);

  constructor() {
    this.synthesis = window.speechSynthesis;
    this.initializeSpeechRecognition();
    this.loadVoices();
    
    // Listen for voice changes
    this.synthesis.addEventListener('voiceschanged', () => this.loadVoices());
  }

  // Configuration Management
  getConfig(): Observable<AccessibilityConfig> {
    return this.config$.asObservable();
  }

  updateConfig(config: Partial<AccessibilityConfig>): void {
    const currentConfig = this.config$.value;
    const newConfig = { ...currentConfig, ...config };
    this.config$.next(newConfig);
    this.saveConfigToStorage(newConfig);
  }

  private saveConfigToStorage(config: AccessibilityConfig): void {
    localStorage.setItem('tinderciegos-accessibility', JSON.stringify(config));
  }

  private loadConfigFromStorage(): AccessibilityConfig | null {
    const stored = localStorage.getItem('tinderciegos-accessibility');
    return stored ? JSON.parse(stored) : null;
  }

  // Speech Recognition
  private initializeSpeechRecognition(): void {
    if (('SpeechRecognition' in window) || ('webkitSpeechRecognition' in window)) {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      this.recognition = new SpeechRecognition();
      
      this.recognition.continuous = false;
      this.recognition.interimResults = false;
      this.recognition.lang = 'es-ES';

      this.recognition.onresult = (event: any) => {
        const command = event.results[0][0].transcript.toLowerCase();
        this.processVoiceCommand(command);
      };

      this.recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        this.announce(SCREEN_READER_MESSAGES.errors.voiceRecognitionUnavailable);
        this.stopListening();
      };

      this.recognition.onend = () => {
        this.stopListening();
      };
    }
  }

  startListening(): void {
    if (this.recognition && !this.isListening$.value) {
      const config = this.config$.value;
      this.recognition.continuous = config.voiceCommands.continuous;
      this.recognition.lang = config.voice.language;
      
      this.recognition.start();
      this.isListening$.next(true);
      this.announce(SCREEN_READER_MESSAGES.actions.voiceCommandListening);
    }
  }

  stopListening(): void {
    if (this.recognition && this.isListening$.value) {
      this.recognition.stop();
      this.isListening$.next(false);
    }
  }

  isListening(): Observable<boolean> {
    return this.isListening$.asObservable();
  }

  private processVoiceCommand(command: string): void {
    const voiceCommands = this.voiceCommands$.value;
    const matchedCommand = voiceCommands.find(vc => {
      const phrases = Array.isArray(vc.phrase) ? vc.phrase : [vc.phrase];
      return phrases.some(phrase => command.includes(phrase.toLowerCase()));
    });

    if (matchedCommand) {
      this.executeVoiceCommand(matchedCommand, command);
      this.announce(SCREEN_READER_MESSAGES.actions.voiceCommandRecognized);
    } else {
      this.announce(SCREEN_READER_MESSAGES.actions.voiceCommandFailed);
    }
  }

  private executeVoiceCommand(command: VoiceCommand, spokenPhrase: string): void {
    // Update success count
    command.successCount++;
    this.updateVoiceCommand(command);

    // Emit command event for components to listen
    const commandEvent = new CustomEvent('voiceCommand', {
      detail: {
        command: command.action,
        parameters: command.parameters,
        originalPhrase: spokenPhrase
      }
    });
    document.dispatchEvent(commandEvent);
  }

  // Speech Synthesis
  speak(text: string, options?: { rate?: number; pitch?: number; volume?: number }): void {
    if (!this.synthesis) return;

    const config = this.config$.value;
    if (!config.voice.enabled) return;

    // Cancel any ongoing speech
    this.synthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    
    // Configure voice
    const voices = this.voices$.value;
    const selectedVoice = voices.find(voice => 
      voice.lang === config.voice.language && 
      voice.name.toLowerCase().includes(config.voice.gender)
    ) || voices[0];

    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }

    utterance.rate = options?.rate || config.voice.speed;
    utterance.pitch = options?.pitch || config.voice.pitch;
    utterance.volume = options?.volume || 1.0;
    utterance.lang = config.voice.language;

    this.synthesis.speak(utterance);
  }

  stopSpeaking(): void {
    if (this.synthesis) {
      this.synthesis.cancel();
    }
  }

  private loadVoices(): void {
    if (this.synthesis) {
      const voices = this.synthesis.getVoices();
      this.voices$.next(voices);
    }
  }

  getVoices(): Observable<SpeechSynthesisVoice[]> {
    return this.voices$.asObservable();
  }

  // Screen Reader Announcements
  announce(message: string): void {
    const config = this.config$.value;
    if (!config.screenReader.enabled) return;

    // Create live region element if it doesn't exist
    let liveRegion = document.getElementById('accessibility-live-region');
    if (!liveRegion) {
      liveRegion = document.createElement('div');
      liveRegion.id = 'accessibility-live-region';
      liveRegion.setAttribute('aria-live', config.screenReader.announcementPriority);
      liveRegion.setAttribute('aria-atomic', 'true');
      liveRegion.style.position = 'absolute';
      liveRegion.style.left = '-10000px';
      liveRegion.style.width = '1px';
      liveRegion.style.height = '1px';
      liveRegion.style.overflow = 'hidden';
      document.body.appendChild(liveRegion);
    }

    liveRegion.textContent = '';
    setTimeout(() => {
      if (liveRegion) {
        liveRegion.textContent = message;
      }
    }, 100);

    // Also speak if voice is enabled
    if (config.voice.enabled && config.voice.autoPlay) {
      this.speak(message);
    }
  }

  getScreenReaderAnnouncements(): Observable<string> {
    return this.screenReaderAnnouncements$.asObservable();
  }

  // Haptic Feedback
  provideHapticFeedback(pattern: HapticPattern): void {
    const config = this.config$.value;
    if (!config.haptics.enabled) return;

    if ('vibrate' in navigator) {
      const adjustedPattern = pattern.pattern.map(duration => 
        duration * pattern.intensity * config.haptics.intensity
      );
      navigator.vibrate(adjustedPattern);
    }

    this.hapticFeedback$.next(pattern);
  }

  getHapticFeedback(): Observable<HapticPattern> {
    return this.hapticFeedback$.asObservable();
  }

  // Voice Commands Management
  getVoiceCommands(): Observable<VoiceCommand[]> {
    return this.voiceCommands$.asObservable();
  }

  addCustomCommand(command: VoiceCommand): void {
    const commands = [...this.voiceCommands$.value];
    commands.push(command);
    this.voiceCommands$.next(commands);
    this.saveVoiceCommandsToStorage(commands);
  }

  updateVoiceCommand(updatedCommand: VoiceCommand): void {
    const commands = this.voiceCommands$.value.map(cmd => 
      cmd.id === updatedCommand.id ? updatedCommand : cmd
    );
    this.voiceCommands$.next(commands);
    this.saveVoiceCommandsToStorage(commands);
  }

  removeVoiceCommand(commandId: string): void {
    const commands = this.voiceCommands$.value.filter(cmd => cmd.id !== commandId);
    this.voiceCommands$.next(commands);
    this.saveVoiceCommandsToStorage(commands);
  }

  private saveVoiceCommandsToStorage(commands: VoiceCommand[]): void {
    localStorage.setItem('tinderciegos-voice-commands', JSON.stringify(commands));
  }

  private loadVoiceCommandsFromStorage(): VoiceCommand[] {
    const stored = localStorage.getItem('tinderciegos-voice-commands');
    return stored ? JSON.parse(stored) : DEFAULT_VOICE_COMMANDS;
  }

  // Keyboard Navigation Helpers
  setFocus(element: HTMLElement): void {
    const config = this.config$.value;
    if (config.keyboard.enabled) {
      element.focus();
      this.announce(element.textContent || element.getAttribute('aria-label') || 'Elemento enfocado');
    }
  }

  trapFocus(container: HTMLElement): () => void {
    const focusableElements = container.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    ) as NodeListOf<HTMLElement>;

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    const handleKeydown = (e: KeyboardEvent) => {
      if (e.key === 'Tab') {
        if (e.shiftKey) {
          if (document.activeElement === firstElement) {
            lastElement.focus();
            e.preventDefault();
          }
        } else {
          if (document.activeElement === lastElement) {
            firstElement.focus();
            e.preventDefault();
          }
        }
      }
    };

    container.addEventListener('keydown', handleKeydown);

    // Return cleanup function
    return () => {
      container.removeEventListener('keydown', handleKeydown);
    };
  }

  // Accessibility Checks
  checkContrastRatio(element1: HTMLElement, element2: HTMLElement): number {
    const color1 = window.getComputedStyle(element1).color;
    const color2 = window.getComputedStyle(element2).backgroundColor;
    
    // Convert hex to rgb and calculate contrast ratio
    // This is a simplified version - in production use a proper contrast checker
    return 4.5; // Placeholder
  }

  // Initialize service
  initialize(): void {
    // Load saved configuration
    const savedConfig = this.loadConfigFromStorage();
    if (savedConfig) {
      this.config$.next(savedConfig);
    }

    // Load saved voice commands
    const savedCommands = this.loadVoiceCommandsFromStorage();
    this.voiceCommands$.next(savedCommands);

    // Detect screen reader
    this.detectScreenReader();

    // Set up keyboard shortcuts
    this.setupKeyboardShortcuts();
  }

  private detectScreenReader(): void {
    // Simple detection - in production use more sophisticated methods
    const userAgent = navigator.userAgent.toLowerCase();
    let detectedType: 'voiceover' | 'talkback' | 'jaws' | 'nvda' | 'auto' = 'auto';

    if (userAgent.includes('mac') && userAgent.includes('safari')) {
      detectedType = 'voiceover';
    } else if (userAgent.includes('android')) {
      detectedType = 'talkback';
    }

    const currentConfig = this.config$.value;
    if (currentConfig.screenReader.type === 'auto') {
      this.updateConfig({
        screenReader: {
          ...currentConfig.screenReader,
          type: detectedType
        }
      });
    }
  }

  private setupKeyboardShortcuts(): void {
    const config = this.config$.value;
    
    document.addEventListener('keydown', (e: KeyboardEvent) => {
      if (!config.keyboard.enabled) return;

      const key = e.key;
      const ctrl = e.ctrlKey;
      const shift = e.shiftKey;
      const alt = e.altKey;

      // Check against configured shortcuts
      const shortcuts = config.keyboard.shortcuts;

      if (this.matchesShortcut(e, shortcuts.startVoiceCommand)) {
        e.preventDefault();
        this.startListening();
      } else if (this.matchesShortcut(e, shortcuts.stopAudio)) {
        e.preventDefault();
        this.stopSpeaking();
      } else if (this.matchesShortcut(e, shortcuts.toggleScreenReader)) {
        e.preventDefault();
        this.toggleScreenReader();
      } else if (this.matchesShortcut(e, shortcuts.toggleHighContrast)) {
        e.preventDefault();
        this.toggleHighContrast();
      }
    });
  }

  private matchesShortcut(event: KeyboardEvent, shortcuts: string[]): boolean {
    return shortcuts.some(shortcut => {
      const keys = shortcut.toLowerCase().split('+');
      const hasCtrl = keys.includes('ctrl');
      const hasShift = keys.includes('shift');
      const hasAlt = keys.includes('alt');
      const mainKey = keys.find(k => !['ctrl', 'shift', 'alt'].includes(k));

      return event.ctrlKey === hasCtrl &&
             event.shiftKey === hasShift &&
             event.altKey === hasAlt &&
             event.key.toLowerCase() === mainKey;
    });
  }

  private toggleScreenReader(): void {
    const config = this.config$.value;
    const newEnabled = !config.screenReader.enabled;
    this.updateConfig({
      screenReader: {
        ...config.screenReader,
        enabled: newEnabled
      }
    });

    const message = newEnabled ? 
      SCREEN_READER_MESSAGES.accessibility.screenReaderEnabled : 
      SCREEN_READER_MESSAGES.accessibility.screenReaderDisabled;
    this.announce(message);
  }

  private toggleHighContrast(): void {
    const config = this.config$.value;
    const newEnabled = !config.visual.highContrast;
    this.updateConfig({
      visual: {
        ...config.visual,
        highContrast: newEnabled
      }
    });

    document.body.classList.toggle('high-contrast', newEnabled);

    const message = newEnabled ? 
      SCREEN_READER_MESSAGES.accessibility.highContrastEnabled : 
      SCREEN_READER_MESSAGES.accessibility.highContrastDisabled;
    this.announce(message);
  }
}
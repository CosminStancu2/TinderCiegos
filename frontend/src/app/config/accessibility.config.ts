// Accessibility Configuration for TinderCiegos
// Voice-first dating app for blind and visually impaired users

export interface AccessibilityConfig {
  // Screen Reader Settings
  screenReader: {
    enabled: boolean;
    type: 'voiceover' | 'talkback' | 'jaws' | 'nvda' | 'auto';
    announcementPriority: 'high' | 'medium' | 'low';
    liveRegions: boolean;
    politeAnnouncements: boolean;
  };

  // Voice Settings
  voice: {
    enabled: boolean;
    speed: number; // 0.5 to 2.0
    pitch: number; // 0.5 to 2.0
    gender: 'male' | 'female' | 'neutral';
    language: string;
    autoPlay: boolean;
    naturalVoice: boolean;
  };

  // Keyboard Navigation
  keyboard: {
    enabled: boolean;
    shortcuts: KeyboardShortcuts;
    focusIndicators: boolean;
    skipLinks: boolean;
    trapFocus: boolean;
  };

  // Haptic Feedback
  haptics: {
    enabled: boolean;
    intensity: number; // 0 to 1
    patterns: HapticPatterns;
    vibrationOnActions: boolean;
  };

  // Visual Enhancements
  visual: {
    highContrast: boolean;
    largeText: boolean;
    focusVisible: boolean;
    reducedMotion: boolean;
    screenMagnification: number;
  };

  // Braille Display
  braille: {
    enabled: boolean;
    displayType: 'refreshable' | 'static';
    cellCount: number;
    bluetoothEnabled: boolean;
  };

  // Audio Feedback
  audio: {
    soundEffects: boolean;
    volume: number; // 0 to 1
    spatialAudio: boolean;
    backgroundMusic: boolean;
  };

  // Voice Commands
  voiceCommands: {
    enabled: boolean;
    wakeWord: string;
    continuous: boolean;
    confidence: number; // 0 to 1
    customCommands: VoiceCommand[];
  };
}

export interface KeyboardShortcuts {
  navigateNext: string[];
  navigatePrevious: string[];
  select: string[];
  goBack: string[];
  openMenu: string[];
  startVoiceCommand: string[];
  stopAudio: string[];
  increaseVolume: string[];
  decreaseVolume: string[];
  toggleScreenReader: string[];
  toggleHighContrast: string[];
}

export interface HapticPatterns {
  success: HapticPattern;
  error: HapticPattern;
  notification: HapticPattern;
  navigation: HapticPattern;
  match: HapticPattern;
  message: HapticPattern;
}

export interface HapticPattern {
  pattern: number[];
  intensity: number;
  duration: number;
}

export interface VoiceCommand {
  id: string;
  phrase: string | string[];
  action: string;
  parameters?: Record<string, any>;
  isCustom: boolean;
  successCount: number;
  failureCount: number;
}

// Default Accessibility Configuration
export const DEFAULT_ACCESSIBILITY_CONFIG: AccessibilityConfig = {
  screenReader: {
    enabled: true,
    type: 'auto',
    announcementPriority: 'high',
    liveRegions: true,
    politeAnnouncements: true
  },

  voice: {
    enabled: true,
    speed: 1.0,
    pitch: 1.0,
    gender: 'neutral',
    language: 'es-ES',
    autoPlay: true,
    naturalVoice: true
  },

  keyboard: {
    enabled: true,
    shortcuts: {
      navigateNext: ['ArrowRight', 'Tab'],
      navigatePrevious: ['ArrowLeft', 'Shift+Tab'],
      select: ['Enter', 'Space'],
      goBack: ['Escape'],
      openMenu: ['Alt+M'],
      startVoiceCommand: ['Ctrl+Shift+V'],
      stopAudio: ['Ctrl+Shift+S'],
      increaseVolume: ['Ctrl+Up'],
      decreaseVolume: ['Ctrl+Down'],
      toggleScreenReader: ['Ctrl+Shift+A'],
      toggleHighContrast: ['Ctrl+Shift+C']
    },
    focusIndicators: true,
    skipLinks: true,
    trapFocus: true
  },

  haptics: {
    enabled: true,
    intensity: 0.7,
    patterns: {
      success: { pattern: [1, 0, 1], intensity: 0.8, duration: 200 },
      error: { pattern: [1, 1, 1], intensity: 1.0, duration: 300 },
      notification: { pattern: [1, 0, 0, 1], intensity: 0.6, duration: 250 },
      navigation: { pattern: [1], intensity: 0.4, duration: 50 },
      match: { pattern: [1, 0, 1, 0, 1], intensity: 0.9, duration: 400 },
      message: { pattern: [1, 1], intensity: 0.5, duration: 100 }
    },
    vibrationOnActions: true
  },

  visual: {
    highContrast: false,
    largeText: false,
    focusVisible: true,
    reducedMotion: false,
    screenMagnification: 1.0
  },

  braille: {
    enabled: false,
    displayType: 'refreshable',
    cellCount: 40,
    bluetoothEnabled: false
  },

  audio: {
    soundEffects: true,
    volume: 0.8,
    spatialAudio: false,
    backgroundMusic: false
  },

  voiceCommands: {
    enabled: true,
    wakeWord: 'hola tinder',
    continuous: false,
    confidence: 0.7,
    customCommands: []
  }
};

// Voice Command Definitions
export const DEFAULT_VOICE_COMMANDS: VoiceCommand[] = [
  {
    id: 'next-profile',
    phrase: 'siguiente perfil',
    action: 'navigateNext',
    isCustom: false,
    successCount: 0,
    failureCount: 0
  },
  {
    id: 'like-profile',
    phrase: ['me gusta', 'like'],
    action: 'likeProfile',
    isCustom: false,
    successCount: 0,
    failureCount: 0
  },
  {
    id: 'pass-profile',
    phrase: ['no me gusta', 'pasa', 'pasar'],
    action: 'passProfile',
    isCustom: false,
    successCount: 0,
    failureCount: 0
  },
  {
    id: 'describe-profile',
    phrase: ['describir perfil', 'descripción del perfil'],
    action: 'describeProfile',
    isCustom: false,
    successCount: 0,
    failureCount: 0
  },
  {
    id: 'start-voice-message',
    phrase: ['enviar mensaje de voz', 'grabar mensaje'],
    action: 'startVoiceMessage',
    isCustom: false,
    successCount: 0,
    failureCount: 0
  },
  {
    id: 'open-chat',
    phrase: ['abrir chat', 'mensajes'],
    action: 'openChat',
    isCustom: false,
    successCount: 0,
    failureCount: 0
  },
  {
    id: 'accessibility-settings',
    phrase: ['configuración de accesibilidad', 'accesibilidad'],
    action: 'openAccessibilitySettings',
    isCustom: false,
    successCount: 0,
    failureCount: 0
  },
  {
    id: 'help',
    phrase: ['ayuda', 'comandos disponibles'],
    action: 'getHelp',
    isCustom: false,
    successCount: 0,
    failureCount: 0
  },
  {
    id: 'play-description',
    phrase: ['reproducir descripción', 'escuchar descripción'],
    action: 'playDescription',
    isCustom: false,
    successCount: 0,
    failureCount: 0
  },
  {
    id: 'stop-audio',
    phrase: ['detener audio', 'parar audio', 'silencio'],
    action: 'stopAudio',
    isCustom: false,
    successCount: 0,
    failureCount: 0
  },
  {
    id: 'volume-up',
    phrase: ['subir volumen', 'más volumen'],
    action: 'volumeUp',
    isCustom: false,
    successCount: 0,
    failureCount: 0
  },
  {
    id: 'volume-down',
    phrase: ['bajar volumen', 'menos volumen'],
    action: 'volumeDown',
    isCustom: false,
    successCount: 0,
    failureCount: 0
  }
];

// WCAG 2.2 Compliance Settings
export const WCAG_COMPLIANCE = {
  colorContrast: {
    normalText: 4.5,
    largeText: 3.0,
    nonText: 3.0
  },
  timing: {
    adjustableTime: true,
    pauseStopHide: true,
    noAutoPlay: false // voice content auto-plays for accessibility
  },
  seizure: {
    noFlashing: true,
    maxFlashing: 3
  },
  navigation: {
    keyboardAccessible: true,
    focusVisible: true,
    skipLinks: true,
    logicalOrder: true
  },
  readability: {
    languageIdentified: true,
    pronunciation: true,
    readingLevel: 8 // target reading level
  },
  predictability: {
    consistentNavigation: true,
    consistentIdentification: true,
    changeNotification: true
  },
  assistance: {
    errorSuggestion: true,
    errorIdentification: true,
    statusMessages: true
  }
};

// Screen Reader Messages
export const SCREEN_READER_MESSAGES = {
  navigation: {
    profileStart: 'Comenzando perfil',
    profileEnd: 'Fin del perfil',
    nextProfile: 'Siguiente perfil',
    previousProfile: 'Perfil anterior',
    likeAction: 'Te gustó este perfil',
    passAction: 'Pasaste este perfil',
    matchFound: '¡Tienes un nuevo match!',
    newMessage: 'Nuevo mensaje recibido'
  },
  actions: {
    recordingStarted: 'Comenzando grabación de voz',
    recordingStopped: 'Grabación detenida',
    voiceCommandListening: 'Escuchando comando de voz',
    voiceCommandRecognized: 'Comando reconocido',
    voiceCommandFailed: 'No se reconoció el comando'
  },
  accessibility: {
    screenReaderEnabled: 'Lector de pantalla activado',
    screenReaderDisabled: 'Lector de pantalla desactivado',
    highContrastEnabled: 'Modo alto contraste activado',
    highContrastDisabled: 'Modo alto contraste desactivado'
  },
  errors: {
    networkError: 'Error de conexión',
    voicePermissionDenied: 'Permiso de micrófono denegado',
    voiceRecognitionUnavailable: 'Reconocimiento de voz no disponible',
    audioPlaybackFailed: 'Error reproduciendo audio'
  }
};
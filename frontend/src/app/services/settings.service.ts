import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { AccessibilityService } from './accessibility.service';
import { VoiceInterfaceService } from './voice-interface.service';

export interface AppSettings {
  notifications: NotificationSettings;
  accessibility: AccessibilitySettings;
  privacy: PrivacySettings;
  audio: AudioSettings;
  language: string;
}

export interface NotificationSettings {
  push_enabled: boolean;
  email_enabled: boolean;
  match_notifications: boolean;
  message_notifications: boolean;
  like_notifications: boolean;
  sound_enabled: boolean;
  vibration_enabled: boolean;
}

export interface AccessibilitySettings {
  voice_guidance: boolean;
  screen_reader_optimized: boolean;
  high_contrast: boolean;
  large_text: boolean;
  speech_rate: number;
  auto_play_voice_bio: boolean;
  haptic_feedback: boolean;
  reduce_motion: boolean;
}

export interface PrivacySettings {
  show_online_status: boolean;
  show_distance: boolean;
  show_age: boolean;
  show_last_active: boolean;
  allow_voice_calls: boolean;
  read_receipts: boolean;
}

export interface AudioSettings {
  voice_messages_auto_play: boolean;
  sound_effects_volume: number;
  tts_volume: number;
  ambient_sounds: boolean;
}

export interface SettingsResponse {
  success: boolean;
  data?: {
    settings: AppSettings;
  };
  message?: string;
}

const DEFAULT_SETTINGS: AppSettings = {
  notifications: {
    push_enabled: true,
    email_enabled: false,
    match_notifications: true,
    message_notifications: true,
    like_notifications: true,
    sound_enabled: true,
    vibration_enabled: true
  },
  accessibility: {
    voice_guidance: true,
    screen_reader_optimized: true,
    high_contrast: false,
    large_text: false,
    speech_rate: 1.0,
    auto_play_voice_bio: true,
    haptic_feedback: true,
    reduce_motion: false
  },
  privacy: {
    show_online_status: true,
    show_distance: true,
    show_age: true,
    show_last_active: true,
    allow_voice_calls: true,
    read_receipts: true
  },
  audio: {
    voice_messages_auto_play: false,
    sound_effects_volume: 0.7,
    tts_volume: 1.0,
    ambient_sounds: false
  },
  language: 'es'
};

@Injectable({
  providedIn: 'root'
})
export class SettingsService {
  private apiBase = 'http://localhost:3000/api';
  private settingsSubject = new BehaviorSubject<AppSettings>(DEFAULT_SETTINGS);
  private loadingSubject = new BehaviorSubject<boolean>(false);
  private storageKey = 'tinderciegos_settings';

  constructor(
    private accessibilityService: AccessibilityService,
    private voiceInterfaceService: VoiceInterfaceService
  ) {
    this.loadLocalSettings();
  }

  get settings(): Observable<AppSettings> {
    return this.settingsSubject.asObservable();
  }

  get currentSettings(): AppSettings {
    return this.settingsSubject.value;
  }

  get isLoading(): Observable<boolean> {
    return this.loadingSubject.asObservable();
  }

  async loadSettings(): Promise<SettingsResponse> {
    try {
      this.loadingSubject.next(true);
      const tokens = this.getTokens();
      const response = await fetch(`${this.apiBase}/settings`, {
        headers: {
          'Authorization': `Bearer ${tokens?.accessToken || ''}`,
          'Content-Type': 'application/json'
        }
      });

      const result = await response.json();
      
      if (result.success && result.data?.settings) {
        this.settingsSubject.next(result.data.settings);
        this.saveLocalSettings(result.data.settings);
        this.applySettings(result.data.settings);
      }
      
      return result;
    } catch (error) {
      console.error('Error loading settings:', error);
      return {
        success: false,
        message: 'Error de conexión'
      };
    } finally {
      this.loadingSubject.next(false);
    }
  }

  async updateSettings(updates: Partial<AppSettings>): Promise<SettingsResponse> {
    try {
      this.loadingSubject.next(true);
      const tokens = this.getTokens();
      const currentSettings = this.settingsSubject.value;
      const newSettings = { ...currentSettings, ...updates };

      const response = await fetch(`${this.apiBase}/settings`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${tokens?.accessToken || ''}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(newSettings)
      });

      const result = await response.json();
      
      if (result.success && result.data?.settings) {
        this.settingsSubject.next(result.data.settings);
        this.saveLocalSettings(result.data.settings);
        this.applySettings(result.data.settings);
        this.announceToScreenReader('Configuración guardada');
      } else {
        this.announceToScreenReader(result.message || 'Error al guardar configuración');
      }
      
      return result;
    } catch (error) {
      this.announceToScreenReader('Error de conexión');
      return {
        success: false,
        message: 'Error de conexión'
      };
    } finally {
      this.loadingSubject.next(false);
    }
  }

  async updateNotificationSettings(notifications: Partial<NotificationSettings>): Promise<SettingsResponse> {
    const currentSettings = this.settingsSubject.value;
    return this.updateSettings({
      ...currentSettings,
      notifications: { ...currentSettings.notifications, ...notifications }
    });
  }

  async updateAccessibilitySettings(accessibility: Partial<AccessibilitySettings>): Promise<SettingsResponse> {
    const currentSettings = this.settingsSubject.value;
    return this.updateSettings({
      ...currentSettings,
      accessibility: { ...currentSettings.accessibility, ...accessibility }
    });
  }

  async updatePrivacySettings(privacy: Partial<PrivacySettings>): Promise<SettingsResponse> {
    const currentSettings = this.settingsSubject.value;
    return this.updateSettings({
      ...currentSettings,
      privacy: { ...currentSettings.privacy, ...privacy }
    });
  }

  async updateAudioSettings(audio: Partial<AudioSettings>): Promise<SettingsResponse> {
    const currentSettings = this.settingsSubject.value;
    return this.updateSettings({
      ...currentSettings,
      audio: { ...currentSettings.audio, ...audio }
    });
  }

  resetToDefaults(): void {
    this.settingsSubject.next(DEFAULT_SETTINGS);
    this.applySettings(DEFAULT_SETTINGS);
    this.saveLocalSettings(DEFAULT_SETTINGS);
    this.announceToScreenReader('Configuración restaurada a valores predeterminados');
  }

  applySettings(settings: AppSettings): void {
    if (settings.accessibility.high_contrast) {
      document.body.classList.add('high-contrast');
    } else {
      document.body.classList.remove('high-contrast');
    }

    if (settings.accessibility.large_text) {
      document.body.classList.add('large-text');
    } else {
      document.body.classList.remove('large-text');
    }

    if (settings.accessibility.reduce_motion) {
      document.body.classList.add('reduce-motion');
    } else {
      document.body.classList.remove('reduce-motion');
    }

    this.voiceInterfaceService.setSpeechRate(settings.accessibility.speech_rate);
    this.voiceInterfaceService.setVolume(settings.audio.tts_volume);

    if (settings.accessibility.haptic_feedback) {
      navigator.vibrate = navigator.vibrate || (() => {});
    }
  }

  private loadLocalSettings(): void {
    try {
      const stored = localStorage.getItem(this.storageKey);
      if (stored) {
        const localSettings = JSON.parse(stored);
        this.settingsSubject.next({ ...DEFAULT_SETTINGS, ...localSettings });
        this.applySettings({ ...DEFAULT_SETTINGS, ...localSettings });
      }
    } catch (error) {
      console.error('Error loading local settings:', error);
    }
  }

  private saveLocalSettings(settings: AppSettings): void {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(settings));
    } catch (error) {
      console.error('Error saving local settings:', error);
    }
  }

  private getTokens(): { accessToken?: string; refreshToken?: string } | null {
    try {
      const stored = localStorage.getItem('tinderciegos_tokens');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  }

  private announceToScreenReader(message: string): void {
    this.accessibilityService.announce(message);
  }
}

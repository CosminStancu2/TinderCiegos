import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { AccessibilityService } from './accessibility.service';
import { VoiceInterfaceService } from './voice-interface.service';

export interface UserProfile {
  id: number;
  name: string;
  age: number;
  birth_date: string;
  gender: 'male' | 'female' | 'other';
  looking_for: 'male' | 'female' | 'other' | 'all';
  location: string;
  bio: string;
  photos: string[];
  voiceBio?: string;
  audioDescription?: string;
  interests: string[];
  is_voice_verified: boolean;
  is_accessibility_verified: boolean;
  distance?: number;
  last_active?: string;
  created_at?: string;
}

export interface ProfileUpdateData {
  name?: string;
  bio?: string;
  location?: string;
  gender?: 'male' | 'female' | 'other';
  looking_for?: 'male' | 'female' | 'other' | 'all';
  interests?: string[];
  photos?: string[];
}

export interface UserSettings {
  notifications_enabled: boolean;
  voice_guidance_enabled: boolean;
  sound_effects_enabled: boolean;
  haptic_feedback_enabled: boolean;
  high_contrast_mode: boolean;
  large_text_mode: boolean;
  speech_rate: number;
  preferred_language: string;
  communication_method: 'voice' | 'text' | 'both';
  distance_radius: number;
  age_range_min: number;
  age_range_max: number;
}

export interface ProfileResponse {
  success: boolean;
  data?: {
    profile?: UserProfile;
    settings?: UserSettings;
  };
  message?: string;
}

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private apiBase = 'http://localhost:3000/api';
  private profileSubject = new BehaviorSubject<UserProfile | null>(null);
  private settingsSubject = new BehaviorSubject<UserSettings | null>(null);
  private loadingSubject = new BehaviorSubject<boolean>(false);

  constructor(
    private accessibilityService: AccessibilityService,
    private voiceInterfaceService: VoiceInterfaceService
  ) {}

  get profile(): Observable<UserProfile | null> {
    return this.profileSubject.asObservable();
  }

  get settings(): Observable<UserSettings | null> {
    return this.settingsSubject.asObservable();
  }

  get isLoading(): Observable<boolean> {
    return this.loadingSubject.asObservable();
  }

  async getMyProfile(): Promise<ProfileResponse> {
    try {
      this.loadingSubject.next(true);
      const tokens = this.getTokens();
      const response = await fetch(`${this.apiBase}/users/me`, {
        headers: {
          'Authorization': `Bearer ${tokens?.accessToken || ''}`,
          'Content-Type': 'application/json'
        }
      });

      const result = await response.json();
      
      if (result.success && result.data?.profile) {
        this.profileSubject.next(result.data.profile);
        if (result.data.settings) {
          this.settingsSubject.next(result.data.settings);
        }
      }
      
      return result;
    } catch (error) {
      this.announceToScreenReader('Error al cargar tu perfil');
      return {
        success: false,
        message: 'Error de conexión'
      };
    } finally {
      this.loadingSubject.next(false);
    }
  }

  async getProfileById(userId: number): Promise<ProfileResponse> {
    try {
      this.loadingSubject.next(true);
      const tokens = this.getTokens();
      const response = await fetch(`${this.apiBase}/users/${userId}`, {
        headers: {
          'Authorization': `Bearer ${tokens?.accessToken || ''}`,
          'Content-Type': 'application/json'
        }
      });

      const result = await response.json();
      
      return result;
    } catch (error) {
      this.announceToScreenReader('Error al cargar el perfil');
      return {
        success: false,
        message: 'Error de conexión'
      };
    } finally {
      this.loadingSubject.next(false);
    }
  }

  async updateProfile(data: ProfileUpdateData): Promise<ProfileResponse> {
    try {
      this.loadingSubject.next(true);
      const tokens = this.getTokens();
      const response = await fetch(`${this.apiBase}/users/me`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${tokens?.accessToken || ''}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      });

      const result = await response.json();
      
      if (result.success && result.data?.profile) {
        this.profileSubject.next(result.data.profile);
        this.announceToScreenReader('Perfil actualizado correctamente');
      } else {
        this.announceToScreenReader(result.message || 'Error al actualizar perfil');
      }
      
      return result;
    } catch (error) {
      this.announceToScreenReader('Error de conexión al actualizar perfil');
      return {
        success: false,
        message: 'Error de conexión'
      };
    } finally {
      this.loadingSubject.next(false);
    }
  }

  async uploadPhoto(photoFile: File): Promise<{ success: boolean; data?: { photoUrl: string }; message?: string }> {
    try {
      this.loadingSubject.next(true);
      const tokens = this.getTokens();
      const formData = new FormData();
      formData.append('photo', photoFile);

      const response = await fetch(`${this.apiBase}/users/me/photos`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${tokens?.accessToken || ''}`
        },
        body: formData
      });

      const result = await response.json();
      
      if (result.success) {
        this.announceToScreenReader('Foto subida correctamente');
        await this.getMyProfile();
      } else {
        this.announceToScreenReader(result.message || 'Error al subir foto');
      }
      
      return result;
    } catch (error) {
      this.announceToScreenReader('Error de conexión al subir foto');
      return {
        success: false,
        message: 'Error de conexión'
      };
    } finally {
      this.loadingSubject.next(false);
    }
  }

  async deletePhoto(photoId: number): Promise<{ success: boolean; message?: string }> {
    try {
      const tokens = this.getTokens();
      const response = await fetch(`${this.apiBase}/users/me/photos/${photoId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${tokens?.accessToken || ''}`,
          'Content-Type': 'application/json'
        }
      });

      const result = await response.json();
      
      if (result.success) {
        this.announceToScreenReader('Foto eliminada');
        await this.getMyProfile();
      }
      
      return result;
    } catch (error) {
      this.announceToScreenReader('Error al eliminar foto');
      return {
        success: false,
        message: 'Error de conexión'
      };
    }
  }

  async updateSettings(settings: Partial<UserSettings>): Promise<{ success: boolean; message?: string }> {
    try {
      const tokens = this.getTokens();
      const response = await fetch(`${this.apiBase}/users/me/settings`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${tokens?.accessToken || ''}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(settings)
      });

      const result = await response.json();
      
      if (result.success && result.data?.settings) {
        this.settingsSubject.next(result.data.settings);
        this.applySettings(result.data.settings);
        this.announceToScreenReader('Configuración actualizada');
      }
      
      return result;
    } catch (error) {
      this.announceToScreenReader('Error al guardar configuración');
      return {
        success: false,
        message: 'Error de conexión'
      };
    }
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<{ success: boolean; message?: string }> {
    try {
      const tokens = this.getTokens();
      const response = await fetch(`${this.apiBase}/users/me/password`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${tokens?.accessToken || ''}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ currentPassword, newPassword })
      });

      const result = await response.json();
      
      if (result.success) {
        this.announceToScreenReader('Contraseña actualizada correctamente');
      } else {
        this.announceToScreenReader(result.message || 'Error al cambiar contraseña');
      }
      
      return result;
    } catch (error) {
      this.announceToScreenReader('Error de conexión');
      return {
        success: false,
        message: 'Error de conexión'
      };
    }
  }

  async deleteAccount(): Promise<{ success: boolean; message?: string }> {
    try {
      const tokens = this.getTokens();
      const response = await fetch(`${this.apiBase}/users/me`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${tokens?.accessToken || ''}`,
          'Content-Type': 'application/json'
        }
      });

      const result = await response.json();
      
      if (result.success) {
        this.announceToScreenReader('Cuenta eliminada');
      }
      
      return result;
    } catch (error) {
      this.announceToScreenReader('Error al eliminar cuenta');
      return {
        success: false,
        message: 'Error de conexión'
      };
    }
  }

  applySettings(settings: UserSettings): void {
    if (settings.high_contrast_mode) {
      document.body.classList.add('high-contrast');
    } else {
      document.body.classList.remove('high-contrast');
    }

    if (settings.large_text_mode) {
      document.body.classList.add('large-text');
    } else {
      document.body.classList.remove('large-text');
    }

    if (settings.speech_rate) {
      this.voiceInterfaceService.setSpeechRate(settings.speech_rate);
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

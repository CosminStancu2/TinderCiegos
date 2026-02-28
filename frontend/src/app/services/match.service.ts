import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { AccessibilityService } from './accessibility.service';
import { VoiceInterfaceService } from './voice-interface.service';

export interface Profile {
  id: string;
  name: string;
  age: number;
  location: string;
  bio: string;
  gender: 'male' | 'female' | 'other';
  voiceBio?: string;
  audioDescription?: string;
  photos?: string[];
  distance?: number;
  interests?: string[];
  is_voice_verified?: boolean;
}

export interface Match {
  id: number;
  user_id: number;
  matched_user_id: number;
  matched_at: string;
  last_interaction?: string;
  status: 'active' | 'blocked' | 'unmatched';
  profile?: Profile;
}

export interface MatchListResponse {
  success: boolean;
  data?: {
    matches: Match[];
    total: number;
    page: number;
    limit: number;
  };
  message?: string;
}

export interface LikeResult {
  success: boolean;
  data?: {
    isMatch: boolean;
    match?: Match;
    profile?: Profile;
  };
  message?: string;
}

@Injectable({
  providedIn: 'root'
})
export class MatchService {
  private apiBase = 'http://localhost:3000/api';
  private matchesSubject = new BehaviorSubject<Match[]>([]);
  private currentProfileSubject = new BehaviorSubject<Profile | null>(null);
  private profilesQueue: Profile[] = [];
  private loadingSubject = new BehaviorSubject<boolean>(false);

  constructor(
    private accessibilityService: AccessibilityService,
    private voiceInterfaceService: VoiceInterfaceService
  ) {
    this.setupVoiceCommands();
  }

  get matches(): Observable<Match[]> {
    return this.matchesSubject.asObservable();
  }

  get currentProfile(): Observable<Profile | null> {
    return this.currentProfileSubject.asObservable();
  }

  get isLoading(): Observable<boolean> {
    return this.loadingSubject.asObservable();
  }

  async getMatches(page: number = 1, limit: number = 20): Promise<MatchListResponse> {
    try {
      const tokens = this.getTokens();
      const response = await fetch(`${this.apiBase}/matches?page=${page}&limit=${limit}`, {
        headers: {
          'Authorization': `Bearer ${tokens?.accessToken || ''}`,
          'Content-Type': 'application/json'
        }
      });

      const result = await response.json();
      
      if (result.success && result.data) {
        this.matchesSubject.next(result.data.matches);
      }
      
      return result;
    } catch (error) {
      this.announceToScreenReader('Error al cargar los matches');
      return {
        success: false,
        message: 'Error de conexión'
      };
    }
  }

  async getDiscoveryProfiles(): Promise<{ success: boolean; data?: { profiles: Profile[] }; message?: string }> {
    try {
      this.loadingSubject.next(true);
      const tokens = this.getTokens();
      const response = await fetch(`${this.apiBase}/matches/discovery`, {
        headers: {
          'Authorization': `Bearer ${tokens?.accessToken || ''}`,
          'Content-Type': 'application/json'
        }
      });

      const result = await response.json();
      
      if (result.success && result.data) {
        this.profilesQueue = result.data.profiles;
        if (this.profilesQueue.length > 0) {
          this.currentProfileSubject.next(this.profilesQueue[0]);
          this.announceProfile(this.profilesQueue[0]);
        }
      }
      
      return result;
    } catch (error) {
      this.announceToScreenReader('Error al cargar perfiles');
      return {
        success: false,
        message: 'Error de conexión'
      };
    } finally {
      this.loadingSubject.next(false);
    }
  }

  async likeProfile(profileId: string): Promise<LikeResult> {
    try {
      const tokens = this.getTokens();
      const response = await fetch(`${this.apiBase}/matches/like`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${tokens?.accessToken || ''}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ profileId })
      });

      const result = await response.json();
      
      if (result.success) {
        if (result.data?.isMatch) {
          this.announceToScreenReader('¡Es un match! ¡Felicidades!');
          this.voiceInterfaceService.speak('¡Es un match! ¡Felicidades!');
        } else {
          this.announceToScreenReader('Like enviado');
        }
        this.moveToNextProfile();
      }
      
      return result;
    } catch (error) {
      this.announceToScreenReader('Error al dar like');
      return {
        success: false,
        message: 'Error de conexión'
      };
    }
  }

  async superLikeProfile(profileId: string): Promise<LikeResult> {
    try {
      const tokens = this.getTokens();
      const response = await fetch(`${this.apiBase}/matches/superlike`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${tokens?.accessToken || ''}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ profileId })
      });

      const result = await response.json();
      
      if (result.success) {
        if (result.data?.isMatch) {
          this.announceToScreenReader('¡Es un match! ¡Felicidades!');
          this.voiceInterfaceService.speak('¡Es un match! ¡Felicidades!');
        } else {
          this.announceToScreenReader('Super like enviado');
        }
        this.moveToNextProfile();
      }
      
      return result;
    } catch (error) {
      this.announceToScreenReader('Error al enviar super like');
      return {
        success: false,
        message: 'Error de conexión'
      };
    }
  }

  async passProfile(profileId: string): Promise<{ success: boolean; message?: string }> {
    try {
      const tokens = this.getTokens();
      const response = await fetch(`${this.apiBase}/matches/pass`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${tokens?.accessToken || ''}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ profileId })
      });

      const result = await response.json();
      
      if (result.success) {
        this.announceToScreenReader('Perfil omitido');
        this.moveToNextProfile();
      }
      
      return result;
    } catch (error) {
      this.announceToScreenReader('Error al omitir perfil');
      return {
        success: false,
        message: 'Error de conexión'
      };
    }
  }

  async unmatch(matchId: number): Promise<{ success: boolean; message?: string }> {
    try {
      const tokens = this.getTokens();
      const response = await fetch(`${this.apiBase}/matches/${matchId}/unmatch`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${tokens?.accessToken || ''}`,
          'Content-Type': 'application/json'
        }
      });

      const result = await response.json();
      
      if (result.success) {
        const currentMatches = this.matchesSubject.value;
        this.matchesSubject.next(currentMatches.filter(m => m.id !== matchId));
        this.announceToScreenReader('Match eliminado');
      }
      
      return result;
    } catch (error) {
      this.announceToScreenReader('Error al eliminar match');
      return {
        success: false,
        message: 'Error de conexión'
      };
    }
  }

  async reportProfile(profileId: number, reason: string): Promise<{ success: boolean; message?: string }> {
    try {
      const tokens = this.getTokens();
      const response = await fetch(`${this.apiBase}/matches/report`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${tokens?.accessToken || ''}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ profileId, reason })
      });

      const result = await response.json();
      
      if (result.success) {
        this.announceToScreenReader('Perfil reportado correctamente');
        this.moveToNextProfile();
      }
      
      return result;
    } catch (error) {
      this.announceToScreenReader('Error al reportar perfil');
      return {
        success: false,
        message: 'Error de conexión'
      };
    }
  }

  moveToNextProfile(): void {
    this.profilesQueue.shift();
    if (this.profilesQueue.length > 0) {
      this.currentProfileSubject.next(this.profilesQueue[0]);
      this.announceProfile(this.profilesQueue[0]);
    } else {
      this.currentProfileSubject.next(null);
      this.getDiscoveryProfiles();
    }
  }

  async playVoiceBio(profile: Profile): Promise<void> {
    if (profile.voiceBio) {
      try {
        await this.voiceInterfaceService.playAudio(profile.voiceBio);
        this.announceToScreenReader(`Reproduciendo voz de ${profile.name}`);
      } catch (error) {
        this.announceToScreenReader('Error al reproducir el audio de voz');
      }
    }
  }

  async playAudioDescription(profile: Profile): Promise<void> {
    if (profile.audioDescription) {
      try {
        await this.voiceInterfaceService.playAudio(profile.audioDescription);
        this.announceToScreenReader(`Reproduciendo descripción de ${profile.name}`);
      } catch (error) {
        this.announceToScreenReader('Error al reproducir la descripción');
      }
    }
  }

  private announceProfile(profile: Profile): void {
    const message = `${profile.name}, ${profile.age} años. ${profile.location}. ${profile.bio || ''}`;
    this.announceToScreenReader(message);
  }

  private setupVoiceCommands(): void {
    document.addEventListener('voiceCommand', ((event: CustomEvent) => {
      const command = event.detail;
      this.handleVoiceCommand(command);
    }) as EventListener);
  }

  private handleVoiceCommand(command: any): void {
    const currentProfile = this.currentProfileSubject.value;
    
    switch (command.action) {
      case 'like':
        if (currentProfile) {
          this.likeProfile(currentProfile.id);
        }
        break;
      case 'pass':
      case 'dislike':
        if (currentProfile) {
          this.passProfile(currentProfile.id);
        }
        break;
      case 'nextProfile':
        this.moveToNextProfile();
        break;
      case 'playVoiceBio':
        if (currentProfile) {
          this.playVoiceBio(currentProfile);
        }
        break;
      case 'playDescription':
        if (currentProfile) {
          this.playAudioDescription(currentProfile);
        }
        break;
      case 'describeProfile':
        if (currentProfile) {
          this.announceProfile(currentProfile);
        }
        break;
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

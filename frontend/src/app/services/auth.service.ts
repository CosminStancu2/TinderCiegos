import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, BehaviorSubject, Subject } from 'rxjs';
import { map, tap } from 'rxjs/operators';
import { AccessibilityService } from './accessibility.service';
import { VoiceInterfaceService } from './voice-interface.service';

export interface User {
  id: number;
  email: string;
  is_verified: boolean;
  accessibility_verified: boolean;
  accessibility_onboarding_completed: boolean;
  preferred_communication_method: string;
  created_at?: string;
  last_login?: string;
  login_count?: number;
  failed_login_attempts?: number;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  name: string;
  birth_date: string;
  gender: 'male' | 'female' | 'other';
  looking_for: 'male' | 'female' | 'other' | 'all';
  accessibility_preferences?: any;
}

export interface AuthResult {
  success: boolean;
  message: string;
  data?: {
    user?: User;
    tokens?: AuthTokens;
  };
  status?: number;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiBase = 'http://localhost:3000/api';
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  private tokensKey = 'tinderciegos_tokens';

  constructor(
    private router: Router,
    private accessibilityService: AccessibilityService,
    private voiceInterfaceService: VoiceInterfaceService
  ) {
    this.loadStoredUser();
    this.setupVoiceCommands();
  }

  // Observable streams
  get currentUser(): Observable<User | null> {
    return this.currentUserSubject.asObservable();
  }

  get isLoggedIn(): boolean {
    return !!this.currentUserSubject.value;
  }

  // Login
  async login(data: LoginData): Promise<AuthResult> {
    try {
      const response = await fetch(`${this.apiBase}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      });

      const result = await response.json();
      
      if (result.success) {
        this.storeTokens(result.data.tokens);
        this.currentUserSubject.next(result.data.user);
        this.announceToScreenReader('Inicio de sesión exitoso');
        return result;
      } else {
        this.announceToScreenReader(`Error de inicio: ${result.message}`);
        return result;
      }
    } catch (error) {
      const errorMessage = 'Error de conexión al intentar iniciar sesión';
      this.announceToScreenReader(errorMessage);
      return {
        success: false,
        message: errorMessage
      };
    }
  }

  // Register
  async register(data: RegisterData): Promise<AuthResult> {
    try {
      const response = await fetch(`${this.apiBase}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      });

      const result = await response.json();
      
      if (result.success) {
        if (result.data.tokens) {
          this.storeTokens(result.data.tokens);
        }
        if (result.data.user) {
          this.currentUserSubject.next(result.data.user);
        }
        this.announceToScreenReader('Registro completado exitosamente');
        return result;
      } else {
        this.announceToScreenReader(`Error en registro: ${result.message}`);
        return result;
      }
    } catch (error) {
      const errorMessage = 'Error de conexión al intentar registrarse';
      this.announceToScreenReader(errorMessage);
      return {
        success: false,
        message: errorMessage
      };
    }
  }

  // Logout
  async logout(): Promise<void> {
    try {
      // Call backend logout if needed
      const tokens = this.getStoredTokens();
      if (tokens?.accessToken) {
        await fetch(`${this.apiBase}/auth/logout`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${tokens.accessToken}`,
            'Content-Type': 'application/json'
          }
        });
      }
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      this.clearTokens();
      this.currentUserSubject.next(null);
      this.announceToScreenReader('Sesión cerrada');
      this.router.navigate(['/login']);
    }
  }

  // Refresh token
  async refreshToken(): Promise<AuthResult> {
    try {
      const refreshToken = this.getRefreshToken();
      if (!refreshToken) {
        throw new Error('No refresh token available');
      }

      const response = await fetch(`${this.apiBase}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ refreshToken })
      });

      const result = await response.json();
      
      if (result.success && result.data.tokens) {
        this.storeTokens(result.data.tokens);
        return result;
      } else {
        throw new Error(result.message || 'Token refresh failed');
      }
    } catch (error) {
      this.logout();
      return {
        success: false,
        message: 'Sesión expirada. Por favor, inicia sesión nuevamente.'
      };
    }
  }

  // Check auth status
  async checkAuthStatus(): Promise<AuthResult> {
    try {
      const tokens = this.getStoredTokens();
      if (!tokens?.accessToken) {
        return { success: false, message: 'No auth tokens found' };
      }

      const response = await fetch(`${this.apiBase}/auth/status`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${tokens.accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      const result = await response.json();
      
      if (result.success && result.data.user) {
        this.currentUserSubject.next(result.data.user);
        return result;
      } else {
        // Try to refresh token
        return await this.refreshToken();
      }
    } catch (error) {
      return {
        success: false,
        message: 'Error checking authentication status'
      };
    }
  }

  // Password recovery
  async forgotPassword(email: string): Promise<AuthResult> {
    try {
      const response = await fetch(`${this.apiBase}/auth/forgot-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email })
      });

      const result = await response.json();
      
      if (result.success) {
        this.announceToScreenReader('Se ha enviado un correo para recuperar tu contraseña');
      }
      
      return result;
    } catch (error) {
      const errorMessage = 'Error al solicitar recuperación de contraseña';
      this.announceToScreenReader(errorMessage);
      return {
        success: false,
        message: errorMessage
      };
    }
  }

  // Reset password
  async resetPassword(token: string, newPassword: string): Promise<AuthResult> {
    try {
      const response = await fetch(`${this.apiBase}/auth/reset-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          token,
          newPassword
        })
      });

      const result = await response.json();
      
      if (result.success) {
        this.announceToScreenReader('Contraseña restablecida exitosamente');
      }
      
      return result;
    } catch (error) {
      const errorMessage = 'Error al restablecer contraseña';
      this.announceToScreenReader(errorMessage);
      return {
        success: false,
        message: errorMessage
      };
    }
  }

  // Email verification
  async verifyEmail(token: string): Promise<AuthResult> {
    try {
      const response = await fetch(`${this.apiBase}/auth/verify-email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ token })
      });

      const result = await response.json();
      
      if (result.success) {
        const user = this.currentUserSubject.value;
        if (user) {
          const updatedUser = { ...user, is_verified: true };
          this.currentUserSubject.next(updatedUser);
        }
        this.announceToScreenReader('Email verificado exitosamente');
      }
      
      return result;
    } catch (error) {
      const errorMessage = 'Error al verificar email';
      this.announceToScreenReader(errorMessage);
      return {
        success: false,
        message: errorMessage
      };
    }
  }

  // Token management
  private getAccessToken(): string {
    const tokens = this.getStoredTokens();
    return tokens?.accessToken || '';
  }

  private getRefreshToken(): string {
    const tokens = this.getStoredTokens();
    return tokens?.refreshToken || '';
  }

  private storeTokens(tokens: AuthTokens): void {
    localStorage.setItem(this.tokensKey, JSON.stringify(tokens));
    
    // Set token expiration timer
    if (tokens.expiresIn) {
      const expirationTime = Date.now() + (tokens.expiresIn * 1000);
      localStorage.setItem('token_expires', expirationTime.toString());
      
      setTimeout(() => {
        this.autoRefresh();
      }, (tokens.expiresIn * 1000) - 5000); // 5 seconds before expiration
    }
  }

  private getStoredTokens(): AuthTokens | null {
    try {
      const stored = localStorage.getItem(this.tokensKey);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  }

  private clearTokens(): void {
    localStorage.removeItem(this.tokensKey);
    localStorage.removeItem('token_expires');
  }

  private loadStoredUser(): void {
    try {
      const tokens = this.getStoredTokens();
      if (tokens && tokens.accessToken) {
        // TODO: Validate token with backend
        // For now, assume valid and load user data
        this.checkAuthStatus();
      }
    } catch (error) {
      console.error('Error loading stored user:', error);
    }
  }

  private async autoRefresh(): Promise<void> {
    try {
      await this.refreshToken();
    } catch (error) {
      console.error('Auto refresh failed:', error);
      // Fallback to manual logout on refresh failure
      this.logout();
    }
  }

  // Setup voice commands for auth
  private setupVoiceCommands(): void {
    this.voiceInterfaceService.commandRecognized.subscribe(command => {
      this.handleAuthCommand(command);
    });
  }

  private handleAuthCommand(command: any): void {
    switch (command.action) {
      case 'login':
        // Voice login would need email/password + voice
        this.announceToScreenReader('Para iniciar sesión con voz, primero introduce tu email y contraseña por teclado');
        break;
      
      case 'logout':
        this.logout();
        break;
      
      case 'voiceLogin':
        this.announceToScreenReader('Inicia autenticación por voz di "Iniciar sesión por voz"');
        break;
      
      case 'showHelp':
        this.announceAuthHelp();
        break;
      
      default:
        this.announceToScreenReader(`Comando de voz no reconocido en autenticación: ${command.action}`);
    }
  }

  private announceAuthHelp(): void {
    const helpText = [
      'Comandos de voz para autenticación:',
      '- "Iniciar sesión por voz" para autenticarte usando tu voz',
      '- "Cerrar sesión" para cerrar sesión actual',
      '- "Mostrar ayuda" para escuchar estas instrucciones'
    ];
    
    helpText.forEach((text, index) => {
      setTimeout(() => {
        this.announceToScreenReader(text);
      }, index * 2000);
    });
  }

  private announceToScreenReader(message: string): void {
    this.accessibilityService.announce(message);
  }
}
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn?: number;
}

const TOKEN_KEY = 'tinderciegos_tokens';
const TOKEN_EXPIRES_KEY = 'token_expires';

@Injectable({
  providedIn: 'root'
})
export class TokenService {
  private tokensSubject = new BehaviorSubject<AuthTokens | null>(null);
  
  constructor() {
    this.loadStoredTokens();
  }

  get tokens$(): Observable<AuthTokens | null> {
    return this.tokensSubject.asObservable();
  }

  get accessToken(): string | null {
    return this.tokensSubject.value?.accessToken ?? null;
  }

  get refreshToken(): string | null {
    return this.tokensSubject.value?.refreshToken ?? null;
  }

  get isAuthenticated(): boolean {
    return !!this.accessToken;
  }

  get isTokenExpired(): boolean {
    const expiresAt = localStorage.getItem(TOKEN_EXPIRES_KEY);
    if (!expiresAt) return true;
    return Date.now() > parseInt(expiresAt, 10);
  }

  setTokens(tokens: AuthTokens): void {
    localStorage.setItem(TOKEN_KEY, JSON.stringify(tokens));
    
    if (tokens.expiresIn) {
      const expirationTime = Date.now() + (tokens.expiresIn * 1000);
      localStorage.setItem(TOKEN_EXPIRES_KEY, expirationTime.toString());
    }
    
    this.tokensSubject.next(tokens);
  }

  clearTokens(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_EXPIRES_KEY);
    this.tokensSubject.next(null);
  }

  async refreshTokens(): Promise<boolean> {
    const currentRefreshToken = this.refreshToken;
    if (!currentRefreshToken) return false;

    try {
      const response = await fetch('/api/auth/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: currentRefreshToken })
      });

      const result = await response.json();

      if (result.success && result.data.tokens) {
        this.setTokens(result.data.tokens);
        return true;
      }
      
      this.clearTokens();
      return false;
    } catch {
      this.clearTokens();
      return false;
    }
  }

  private loadStoredTokens(): void {
    try {
      const stored = localStorage.getItem(TOKEN_KEY);
      if (stored) {
        const tokens = JSON.parse(stored) as AuthTokens;
        if (tokens.accessToken && !this.isTokenExpired) {
          this.tokensSubject.next(tokens);
        } else {
          this.clearTokens();
        }
      }
    } catch {
      this.clearTokens();
    }
  }
}

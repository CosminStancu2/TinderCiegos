import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { Router } from '@angular/router';
import { AccessibilityService } from '../services/accessibility.service';

const TOKEN_KEY = 'tinderciegos_tokens';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const accessibilityService = inject(AccessibilityService);
  
  const tokens = getStoredTokens();
  
  if (tokens?.accessToken) {
    req = req.clone({
      setHeaders: {
        Authorization: `Bearer ${tokens.accessToken}`
      }
    });
  }

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401) {
        const refreshToken = tokens?.refreshToken;
        
        if (refreshToken) {
          return refreshAccessToken(refreshToken, req, next, router, accessibilityService);
        } else {
          clearTokens();
          accessibilityService.announce('Sesión expirada. Por favor, inicia sesión nuevamente.');
          router.navigate(['/login']);
        }
      } else if (error.status === 0) {
        accessibilityService.announce('Error de conexión con el servidor');
      }
      
      return throwError(() => error);
    })
  );
};

function getStoredTokens(): { accessToken: string; refreshToken: string } | null {
  try {
    const stored = localStorage.getItem(TOKEN_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
}

function clearTokens(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem('token_expires');
}

async function refreshAccessToken(
  refreshToken: string,
  req: any,
  next: any,
  router: Router,
  accessibilityService: AccessibilityService
) {
  try {
    const response = await fetch('/api/auth/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken })
    });

    const result = await response.json();

    if (result.success && result.data.tokens) {
      localStorage.setItem(TOKEN_KEY, JSON.stringify(result.data.tokens));
      
      const newReq = req.clone({
        setHeaders: {
          Authorization: `Bearer ${result.data.tokens.accessToken}`
        }
      });
      
      return next(newReq);
    } else {
      clearTokens();
      accessibilityService.announce('Sesión expirada. Por favor, inicia sesión nuevamente.');
      router.navigate(['/login']);
      return throwError(() => new Error('Token refresh failed'));
    }
  } catch (error) {
    clearTokens();
    router.navigate(['/login']);
    return throwError(() => error);
  }
}

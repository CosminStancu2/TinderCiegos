import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';

export const authGuard: CanActivateFn = (route, state) => {
  const router = inject(Router);

  // Check localStorage for demo tokens
  const tokens = localStorage.getItem('tinderciegos_tokens');
  if (tokens) {
    try {
      const parsed = JSON.parse(tokens);
      if (parsed.accessToken && parsed.accessToken.startsWith('demo_')) {
        return true;
      }
    } catch {}
  }

  router.navigate(['/login'], { 
    queryParams: { returnUrl: state.url } 
  });
  return false;
};

export const publicGuard: CanActivateFn = (route, state) => {
  const router = inject(Router);

  // Check if user is already logged in - if so, redirect to discover
  const tokens = localStorage.getItem('tinderciegos_tokens');
  if (tokens) {
    try {
      const parsed = JSON.parse(tokens);
      if (parsed.accessToken) {
        router.navigate(['/discover']);
        return false;
      }
    } catch {}
  }

  return true;
};

import rateLimit from 'express-rate-limit';
import { Request, Response, NextFunction } from 'express';
import { ApiResponse } from '../types';
import { RateLimitError } from '../errors/api.errors';

// Different rate limit configurations for different endpoints
const rateLimitConfigs = {
  // General API rate limit (per IP)
  general: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // 100 requests per 15 minutes
    message: 'Too many requests from this IP, please try again later.',
    accessibilityMessage: 'Demasiadas solicitudes desde esta IP, por favor intenta más tarde.'
  },

  // Auth endpoints - more restrictive
  auth: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // 5 login attempts per 15 minutes
    message: 'Too many authentication attempts, please try again later.',
    accessibilityMessage: 'Demasiados intentos de autenticación, por favor intenta más tarde.'
  },

  // Password reset - very restrictive
  passwordReset: {
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 3, // 3 password reset requests per hour
    message: 'Too many password reset requests, please try again later.',
    accessibilityMessage: 'Demasiadas solicitudes de restablecimiento de contraseña, por favor intenta más tarde.'
  },

  // File upload - restrictive due to resource usage
  fileUpload: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10, // 10 file uploads per 15 minutes
    message: 'Too many file uploads, please try again later.',
    accessibilityMessage: 'Demasiadas cargas de archivo, por favor intenta más tarde.'
  },

  // Message sending - higher limit for chat functionality
  messaging: {
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 30, // 30 messages per minute
    message: 'Too many messages, please slow down.',
    accessibilityMessage: 'Demasiados mensajes, por favor reduce la velocidad.'
  },

  // Profile updates - moderate limit
  profileUpdate: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10, // 10 profile updates per 15 minutes
    message: 'Too many profile updates, please try again later.',
    accessibilityMessage: 'Demasiadas actualizaciones de perfil, por favor intenta más tarde.'
  },

  // Voice operations - moderate limit
  voice: {
    windowMs: 5 * 60 * 1000, // 5 minutes
    max: 20, // 20 voice operations per 5 minutes
    message: 'Too many voice operations, please try again later.',
    accessibilityMessage: 'Demasiadas operaciones de voz, por favor intenta más tarde.'
  }
};

// Custom rate limiter that returns standardized responses
export class CustomRateLimiter {
  static create(config: keyof typeof rateLimitConfigs) {
    const limitConfig = rateLimitConfigs[config];
    
    return rateLimit({
      windowMs: limitConfig.windowMs,
      max: limitConfig.max,
      message: {
        success: false,
        message: limitConfig.message,
        accessibility: {
          screenReader: limitConfig.accessibilityMessage
        }
      },
      standardHeaders: true, // Return rate limit info in headers
      legacyHeaders: false, // Disable the X-RateLimit headers
      handler: (req: Request, res: Response) => {
        const response: ApiResponse = {
          success: false,
          message: limitConfig.message,
          accessibility: {
            screenReader: limitConfig.accessibilityMessage
          }
        };

        res.status(429).json(response);
      },
      skip: (req: Request) => {
        // Skip rate limiting for health checks and internal monitoring
        if (req.path === '/health' || req.path === '/status') {
          return true;
        }

        // Skip for trusted IP ranges (if configured)
        const trustedIPs = process.env.TRUSTED_IPS?.split(',') || [];
        if (req.ip && trustedIPs.includes(req.ip)) {
          return true;
        }

        return false;
      }
    });
  }

  // Per-user rate limiting (for authenticated routes)
  static perUserRateLimit(options: {
    windowMs: number;
    maxRequests: number;
    message?: string;
    accessibilityMessage?: string;
  }) {
    const requests = new Map<string, { count: number; resetTime: number }>();

    return (req: Request, res: Response, next: NextFunction) => {
      // For authenticated users, use user ID; for unauthenticated, use IP
      const identifier = ((req as any).user?.id || req.ip) as string;
      const now = Date.now();
      const resetTime = now + options.windowMs;

      // Clean up expired entries
      for (const [key, data] of requests.entries()) {
        if (data.resetTime < now) {
          requests.delete(key);
        }
      }

      // Check current user's request count
      const userRequests = requests.get(identifier);
      
      if (!userRequests) {
        // First request from this user
        requests.set(identifier, { count: 1, resetTime });
        return next();
      }

      if (userRequests.count >= options.maxRequests) {
        const response: ApiResponse = {
          success: false,
          message: options.message || 'Too many requests, please try again later.',
          accessibility: {
            screenReader: options.accessibilityMessage || 'Demasiadas solicitudes, por favor intenta más tarde.'
          }
        };

        res.set({
          'X-RateLimit-Limit': options.maxRequests.toString(),
          'X-RateLimit-Remaining': '0',
          'X-RateLimit-Reset': userRequests.resetTime.toString()
        });

        return res.status(429).json(response);
      }

      // Increment request count
      userRequests.count++;
      requests.set(identifier, userRequests);

      // Add rate limit headers
      const remaining = options.maxRequests - userRequests.count;
      res.set({
        'X-RateLimit-Limit': options.maxRequests.toString(),
        'X-RateLimit-Remaining': remaining.toString(),
        'X-RateLimit-Reset': userRequests.resetTime.toString()
      });

      next();
    };
  }

  // Progressive rate limiting (gets more restrictive with repeated violations)
  static progressiveRateLimit(baseConfig: keyof typeof rateLimitConfigs) {
    const violationCounts = new Map<string, { count: number; lastViolation: number }>();

    return (req: Request, res: Response, next: Function) => {
      const identifier = req.ip;
      const now = Date.now();
      const baseLimitConfig = rateLimitConfigs[baseConfig];

      // Clean up old violations (older than 24 hours)
      for (const [key, data] of violationCounts.entries()) {
        if (now - data.lastViolation > 24 * 60 * 60 * 1000) {
          violationCounts.delete(key);
        }
      }

      const violations = violationCounts.get(identifier as string);
      
      if (!violations) {
        // First time user
        violationCounts.set(identifier as string, { count: 0, lastViolation: 0 });
        return next();
      }

      // Calculate progressive penalty
      let maxRequests = baseLimitConfig.max;
      let windowMs = baseLimitConfig.windowMs;

      if (violations.count > 0 && now - violations.lastViolation < 60 * 60 * 1000) {
        // User has recent violations - increase penalty
        const penalty = Math.pow(2, violations.count);
        maxRequests = Math.max(1, Math.floor(baseLimitConfig.max / penalty));
        windowMs = baseLimitConfig.windowMs * penalty;
      }

      // Create temporary rate limiter with adjusted limits
      const limiter = rateLimit({
        windowMs,
        max: maxRequests,
        keyGenerator: () => identifier as string,
        handler: () => {
          // Record violation
          violations.count++;
          violations.lastViolation = now;
          violationCounts.set(identifier as string, violations);

          const response: ApiResponse = {
            success: false,
            message: `Rate limit exceeded. Penalty level: ${violations.count}. Please wait ${Math.ceil(windowMs / 60000)} minutes.`,
            accessibility: {
              screenReader: `Límite de solicitudes excedido. Nivel de penalización: ${violations.count}. Por favor espera ${Math.ceil(windowMs / 60000)} minutos.`
            }
          };

          res.status(429).json(response);
        }
      });

      limiter(req, res, next as NextFunction);
    };
  }
}

// Export configured rate limiters
export const rateLimiters = {
  general: CustomRateLimiter.create('general'),
  auth: CustomRateLimiter.create('auth'),
  passwordReset: CustomRateLimiter.create('passwordReset'),
  fileUpload: CustomRateLimiter.create('fileUpload'),
  messaging: CustomRateLimiter.create('messaging'),
  profileUpdate: CustomRateLimiter.create('profileUpdate'),
  voice: CustomRateLimiter.create('voice'),
  progressiveAuth: CustomRateLimiter.progressiveRateLimit('auth'),
  perUserMessages: CustomRateLimiter.perUserRateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute
    maxRequests: 20,
    message: 'Too many messages sent recently',
    accessibilityMessage: 'Demasiados mensajes enviados recientemente'
  }),
  perUserProfileUpdates: CustomRateLimiter.perUserRateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 5,
    message: 'Too many profile updates recently',
    accessibilityMessage: 'Demasiadas actualizaciones de perfil recientemente'
  })
};
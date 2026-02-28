// @ts-nocheck
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import crypto from 'crypto-js';
import { config } from '../config';
import { User, ApiResponse } from '../types';
import { EmailService } from './email.service';
import { UserService } from './user.service';

export class AuthService {
  private static instance: AuthService;
  private emailService: EmailService;
  private userService: UserService;

  private constructor() {
    // Note: Services will be injected via ServiceContainer
  }

  public static getInstance(): AuthService {
    if (!AuthService.instance) {
      AuthService.instance = new AuthService();
    }
    return AuthService.instance;
  }

  public setEmailService(emailService: EmailService): void {
    this.emailService = emailService;
  }

  public setUserService(userService: UserService): void {
    this.userService = userService;
  }

  public async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, 12);
  }

  public async comparePassword(password: string, hashedPassword: string): Promise<boolean> {
    return bcrypt.compare(password, hashedPassword);
  }

  public generateAccessToken(user: Pick<User, 'id' | 'email'>): string {
    return jwt.sign(
      { 
        userId: user.id, 
        email: user.email 
      },
      config.jwt.secret,
      { 
        expiresIn: config.jwt.expiresIn,
        issuer: 'tinderciegos-api',
        audience: 'tinderciegos-client'
      }
    );
  }

  public generateRefreshToken(user: Pick<User, 'id' | 'email'>): string {
    return jwt.sign(
      { 
        userId: user.id, 
        email: user.email,
        type: 'refresh'
      },
      config.jwt.refreshSecret,
      { 
        expiresIn: config.jwt.refreshExpiresIn,
        issuer: 'tinderciegos-api',
        audience: 'tinderciegos-client'
      }
    );
  }

  public verifyAccessToken(token: string): any {
    try {
      return jwt.verify(token, config.jwt.secret, {
        issuer: 'tinderciegos-api',
        audience: 'tinderciegos-client'
      });
    } catch (error) {
      throw new Error('Invalid or expired access token');
    }
  }

  public verifyRefreshToken(token: string): any {
    try {
      const decoded = jwt.verify(token, config.jwt.refreshSecret, {
        issuer: 'tinderciegos-api',
        audience: 'tinderciegos-client'
      });
      
      if (decoded.type !== 'refresh') {
        throw new Error('Invalid token type');
      }
      
      return decoded;
    } catch (error) {
      throw new Error('Invalid or expired refresh token');
    }
  }

  public async validateEmail(email: string): Promise<boolean> {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  public async validatePassword(password: string): Promise<boolean> {
    return password.length >= 8;
  }

  public generatePasswordResetToken(): string {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  }

  public extractTokenFromHeader(authHeader?: string): string | null {
    if (!authHeader) {
      return null;
    }
    
    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      return null;
    }
    
    return parts[1] || null;
  }

  // Email verification methods
  public async sendEmailVerification(email: string, userId: string): Promise<void> {
    const token = this.generateEmailVerificationToken(userId);
    // In a real app, you'd store this token in database
    await this.emailService.sendVerificationEmail(email, token);
  }

  public async verifyEmailToken(token: string): Promise<{ valid: boolean; userId?: string }> {
    try {
      const decoded = jwt.verify(token, config.jwt.secret, {
        issuer: 'tinderciegos-api',
        audience: 'tinderciegos-client'
      }) as any;

      if (decoded.type !== 'email_verification') {
        return { valid: false };
      }

      return { valid: true, userId: decoded.userId };
    } catch (error) {
      return { valid: false };
    }
  }

  // Password reset methods
  public async generatePasswordResetToken(email: string): Promise<string | null> {
    const user = await this.userService.getUserByEmail(email);
    if (!user) {
      return null; // Don't reveal if user exists
    }

    const token = jwt.sign(
      { 
        userId: user.id, 
        email: user.email,
        type: 'password_reset'
      },
      config.jwt.secret,
      { 
        expiresIn: '1h', // 1 hour expiry for security
        issuer: 'tinderciegos-api',
        audience: 'tinderciegos-client'
      }
    );

    await this.emailService.sendPasswordResetEmail(email, token);
    return token;
  }

  public async verifyPasswordResetToken(token: string): Promise<{ valid: boolean; userId?: string; email?: string }> {
    try {
      const decoded = jwt.verify(token, config.jwt.secret, {
        issuer: 'tinderciegos-api',
        audience: 'tinderciegos-client'
      }) as any;

      if (decoded.type !== 'password_reset') {
        return { valid: false };
      }

      return { 
        valid: true, 
        userId: decoded.userId, 
        email: decoded.email 
      };
    } catch (error) {
      return { valid: false };
    }
  }

public async resetPassword(userId: string, newPassword: string): Promise<void> {
    const hashedPassword = await this.hashPassword(newPassword);
    await this.userService.updateUserPassword(userId, hashedPassword);
  }

  public async comparePasswords(plainPassword: string, hashedPassword: string): Promise<boolean> {
    return bcrypt.compare(plainPassword, hashedPassword);
  }

  // Token verification methods
  public generateTokens(user: User): { accessToken: string; refreshToken: string } {
    const accessToken = jwt.sign(
      { 
        sub: user.id,
        email: user.email,
        type: 'access'
      },
      config.jwt.secret,
      { 
        expiresIn: config.jwt.expiresIn,
        issuer: 'tinderciegos-api',
        audience: 'tinderciegos-client'
      }
    );

    const refreshToken = jwt.sign(
      { 
        sub: user.id,
        email: user.email,
        type: 'refresh'
      },
      config.jwt.refreshSecret,
      { 
        expiresIn: config.jwt.refreshExpiresIn,
        issuer: 'tinderciegos-api',
        audience: 'tinderciegos-client'
      }
    );

    return { accessToken, refreshToken };
  }

  public verifyAccessToken(token: string): any {
    return jwt.verify(token, config.jwt.secret, {
      issuer: 'tinderciegos-api',
      audience: 'tinderciegos-client'
    });
  }

  public verifyRefreshToken(token: string): any {
    return jwt.verify(token, config.jwt.refreshSecret, {
      issuer: 'tinderciegos-api',
      audience: 'tinderciegos-client'
    });
  }

  public verifyToken(token: string): any {
    try {
      // Try access token first
      return this.verifyAccessToken(token);
    } catch (error) {
      try {
        // Try refresh token
        return this.verifyRefreshToken(token);
      } catch (refreshError) {
        throw new Error('Invalid token');
      }
    }
  }

  // Refresh token management
  public async revokeRefreshToken(refreshToken: string): Promise<void> {
    // In a real app, you'd add the token to a blacklist in database
    // For now, we just verify it's invalid
    try {
      this.verifyRefreshToken(refreshToken);
    } catch (error) {
      // Token is already invalid
    }
  }

  // Helper methods
  private generateEmailVerificationToken(userId: string): string {
    return jwt.sign(
      { 
        userId, 
        type: 'email_verification'
      },
      config.jwt.secret,
      { 
        expiresIn: '24h', // 24 hours for email verification
        issuer: 'tinderciegos-api',
        audience: 'tinderciegos-client'
      }
    );
  }

  // Password strength validation
  public validatePasswordStrength(password: string): { 
    isValid: boolean; 
    errors: string[] 
  } {
    const errors: string[] = [];

    if (password.length < 8) {
      errors.push('La contraseña debe tener al menos 8 caracteres');
    }

    if (password.length > 50) {
      errors.push('La contraseña no puede exceder 50 caracteres');
    }

    if (!/[A-Z]/.test(password)) {
      errors.push('La contraseña debe contener al menos una letra mayúscula');
    }

    if (!/[a-z]/.test(password)) {
      errors.push('La contraseña debe contener al menos una letra minúscula');
    }

    if (!/[0-9]/.test(password)) {
      errors.push('La contraseña debe contener al menos un número');
    }

    if (!/[^A-Za-z0-9]/.test(password)) {
      errors.push('La contraseña debe contener al menos un carácter especial');
    }

    // Common passwords check
    const commonPasswords = ['password', '123456', 'qwerty', 'abc123'];
    if (commonPasswords.some(commonPass => password.toLowerCase().includes(commonPass))) {
      errors.push('La contraseña es demasiado común y no segura');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  // Account lockout (simplified version)
  public async checkAccountLock(email: string): Promise<{
    isLocked: boolean;
    remainingAttempts?: number;
    lockoutTime?: number;
  }> {
    // In a real app, you'd track failed attempts in database
    // For now, return unlocked status
    return { isLocked: false };
  }

  public async recordFailedAttempt(email: string): Promise<void> {
    // In a real app, you'd increment failed attempts counter
    console.log(`Failed login attempt recorded for: ${email}`);
  }

  public async clearFailedAttempts(email: string): Promise<void> {
    // In a real app, you'd reset failed attempts counter
    console.log(`Failed attempts cleared for: ${email}`);
  }

  // Two-factor authentication placeholder
  public async generate2FACode(userId: string): Promise<string> {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    
    // In a real app, you'd store this code with expiry
    console.log(`2FA code for user ${userId}: ${code}`);
    
    return code;
  }

  public async verify2FACode(userId: string, code: string): Promise<boolean> {
    // In a real app, you'd verify against stored code
    // For demo, accept any 6-digit code
    return code.length === 6 && /^\d+$/.test(code);
  }
}
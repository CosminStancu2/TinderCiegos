import { AuthService } from './auth.service';
import { UserService } from './user.service';
import { EmailService } from './email.service';

/**
 * Service container to manage singleton instances and avoid circular dependencies
 */
export class ServiceContainer {
  private static instance: ServiceContainer;
  private authService: AuthService;
  private userService: UserService;
  private emailService: EmailService;

  private constructor() {
    // Initialize services in dependency order
    this.emailService = EmailService.getInstance();
    this.authService = AuthService.getInstance();
    this.userService = UserService.getInstance();
    
    // Set cross-references to break circular dependencies
    this.userService.setAuthService(this.authService);
    this.authService.setEmailService(this.emailService);
  }

  public static getInstance(): ServiceContainer {
    if (!ServiceContainer.instance) {
      ServiceContainer.instance = new ServiceContainer();
    }
    return ServiceContainer.instance;
  }

  public getAuthService(): AuthService {
    return this.authService;
  }

  public getUserService(): UserService {
    return this.userService;
  }

  public getEmailService(): EmailService {
    return this.emailService;
  }
}
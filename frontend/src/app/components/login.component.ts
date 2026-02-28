import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { AccessibilityService } from '../services/accessibility.service';
import { VoiceInterfaceService } from '../services/voice-interface.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.html',
  styleUrls: ['./login.scss']
})
export class LoginComponent implements OnInit, OnDestroy {
  loginData = {
    email: '',
    password: ''
  };

  isLoading = false;
  errorMessage = '';
  showPassword = false;
  rememberMe = false;

  private subscriptions: Subscription[] = [];

  constructor(
    private authService: AuthService,
    private accessibilityService: AccessibilityService,
    private voiceInterfaceService: VoiceInterfaceService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.setupVoiceCommands();
    this.announceToScreenReader('Página de inicio de sesión cargada');
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }

  async onSubmit(): Promise<void> {
    if (!this.validateForm()) return;

    this.isLoading = true;
    this.errorMessage = '';

    try {
      const result = await this.authService.login(this.loginData);

      if (result.success) {
        this.announceToScreenReader('Inicio de sesión exitoso');
        const returnUrl = this.route.snapshot.queryParams['returnUrl'] || '/profile';
        this.router.navigate([returnUrl]);
      } else {
        this.errorMessage = result.message;
        this.announceToScreenReader(`Error: ${result.message}`);
      }
    } catch (error) {
      this.errorMessage = 'Error de conexión';
      this.announceToScreenReader('Error de conexión');
    } finally {
      this.isLoading = false;
    }
  }

  private validateForm(): boolean {
    this.errorMessage = '';

    if (!this.loginData.email.trim()) {
      this.errorMessage = 'El correo electrónico es requerido';
      this.announceToScreenReader(this.errorMessage);
      return false;
    }

    if (!this.loginData.password) {
      this.errorMessage = 'La contraseña es requerida';
      this.announceToScreenReader(this.errorMessage);
      return false;
    }

    if (!this.isValidEmail(this.loginData.email)) {
      this.errorMessage = 'Correo electrónico inválido';
      this.announceToScreenReader(this.errorMessage);
      return false;
    }

    return true;
  }

  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
    this.announceToScreenReader(this.showPassword ? 'Contraseña visible' : 'Contraseña oculta');
  }

  async forgotPassword(): Promise<void> {
    if (!this.loginData.email) {
      this.errorMessage = 'Ingresa tu correo electrónico para recuperar la contraseña';
      this.announceToScreenReader(this.errorMessage);
      return;
    }

    this.isLoading = true;
    try {
      const result = await this.authService.forgotPassword(this.loginData.email);
      if (result.success) {
        this.announceToScreenReader('Se ha enviado un correo para recuperar tu contraseña');
      } else {
        this.announceToScreenReader(result.message);
      }
    } catch (error) {
      this.announceToScreenReader('Error al solicitar recuperación');
    } finally {
      this.isLoading = false;
    }
  }

  goToRegister(): void {
    this.router.navigate(['/register']);
  }

  private setupVoiceCommands(): void {
    this.voiceInterfaceService.commandRecognized.subscribe(command => {
      this.handleVoiceCommand(command);
    });
  }

  private handleVoiceCommand(command: any): void {
    switch (command.action) {
      case 'submit':
      case 'login':
        this.onSubmit();
        break;
      case 'showPassword':
        this.togglePasswordVisibility();
        break;
      case 'forgotPassword':
        this.forgotPassword();
        break;
      case 'goToRegister':
        this.goToRegister();
        break;
    }
  }

  getInputLabel(field: string): string {
    const labels: { [key: string]: string } = {
      email: 'Correo electrónico',
      password: 'Contraseña'
    };
    return labels[field] || field;
  }

  private announceToScreenReader(message: string): void {
    this.accessibilityService.announce(message);
  }
}

import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { AuthService, RegisterData } from '../services/auth.service';
import { AccessibilityService } from '../services/accessibility.service';
import { VoiceInterfaceService } from '../services/voice-interface.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './register.html',
  styleUrls: ['./register.scss']
})
export class RegisterComponent implements OnInit, OnDestroy {
  registerData: RegisterData = {
    email: '',
    password: '',
    name: '',
    birth_date: '',
    gender: 'other',
    looking_for: 'all'
  };

  confirmPassword = '';
  isLoading = false;
  errorMessage = '';
  showPassword = false;
  currentStep = 1;
  totalSteps = 3;

  private subscriptions: Subscription[] = [];

  constructor(
    private authService: AuthService,
    private accessibilityService: AccessibilityService,
    private voiceInterfaceService: VoiceInterfaceService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.setupVoiceCommands();
    this.announceToScreenReader('Página de registro cargada. Paso 1 de 3');
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }

  async onSubmit(): Promise<void> {
    if (!this.validateForm()) return;

    this.isLoading = true;
    this.errorMessage = '';

    try {
      const result = await this.authService.register(this.registerData);

      if (result.success) {
        this.announceToScreenReader('Registro exitoso. Bienvenido a TinderCiegos');
        this.router.navigate(['/profile']);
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

    if (this.currentStep === 1) {
      if (!this.registerData.email.trim()) {
        this.errorMessage = 'El correo electrónico es requerido';
        this.announceToScreenReader(this.errorMessage);
        return false;
      }
      if (!this.isValidEmail(this.registerData.email)) {
        this.errorMessage = 'Correo electrónico inválido';
        this.announceToScreenReader(this.errorMessage);
        return false;
      }
      if (!this.registerData.password || this.registerData.password.length < 8) {
        this.errorMessage = 'La contraseña debe tener al menos 8 caracteres';
        this.announceToScreenReader(this.errorMessage);
        return false;
      }
      if (this.registerData.password !== this.confirmPassword) {
        this.errorMessage = 'Las contraseñas no coinciden';
        this.announceToScreenReader(this.errorMessage);
        return false;
      }
    }

    if (this.currentStep === 2) {
      if (!this.registerData.name.trim()) {
        this.errorMessage = 'El nombre es requerido';
        this.announceToScreenReader(this.errorMessage);
        return false;
      }
      if (!this.registerData.birth_date) {
        this.errorMessage = 'La fecha de nacimiento es requerida';
        this.announceToScreenReader(this.errorMessage);
        return false;
      }
      const age = this.calculateAge(this.registerData.birth_date);
      if (age < 18) {
        this.errorMessage = 'Debes tener al menos 18 años para registrarte';
        this.announceToScreenReader(this.errorMessage);
        return false;
      }
    }

    return true;
  }

  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  private calculateAge(birthDate: string): number {
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  }

  nextStep(): void {
    if (this.validateForm()) {
      if (this.currentStep < this.totalSteps) {
        this.currentStep++;
        this.announceToScreenReader(`Paso ${this.currentStep} de ${this.totalSteps}`);
      } else {
        this.onSubmit();
      }
    }
  }

  previousStep(): void {
    if (this.currentStep > 1) {
      this.currentStep--;
      this.announceToScreenReader(`Paso ${this.currentStep} de ${this.totalSteps}`);
    }
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
    this.announceToScreenReader(this.showPassword ? 'Contraseña visible' : 'Contraseña oculta');
  }

  goToLogin(): void {
    this.router.navigate(['/login']);
  }

  getStepTitle(step: number): string {
    const titles: { [key: number]: string } = {
      1: 'Cuenta',
      2: 'Información personal',
      3: 'Preferencias'
    };
    return titles[step] || '';
  }

  private setupVoiceCommands(): void {
    this.voiceInterfaceService.commandRecognized.subscribe(command => {
      this.handleVoiceCommand(command);
    });
  }

  private handleVoiceCommand(command: any): void {
    switch (command.action) {
      case 'nextStep':
      case 'continue':
        this.nextStep();
        break;
      case 'previousStep':
      case 'back':
        this.previousStep();
        break;
      case 'submit':
      case 'register':
        if (this.currentStep === this.totalSteps) {
          this.onSubmit();
        }
        break;
    }
  }

  private announceToScreenReader(message: string): void {
    this.accessibilityService.announce(message);
  }
}

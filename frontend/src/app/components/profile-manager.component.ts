import { Component, Input, Output, EventEmitter, ChangeDetectorRef, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { VoiceInterfaceService } from '../services/voice-interface.service';
import { AccessibilityService } from '../services/accessibility.service';

@Component({
  selector: 'app-profile-manager',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './profile-manager.html',
  styleUrls: ['./profile-manager.scss']
})
export class ProfileManagerComponent implements OnInit {
  @Output() profileUpdated = new EventEmitter<any>();
  @Output() closeProfile = new EventEmitter<void>();

  // Profile Data
  profileData = {
    name: '',
    birth_date: '',
    gender: '',
    looking_for: '',
    bio: '',
    city: '',
    country: '',
    height_cm: '',
    body_type: '',
    exercise: '',
    education: '',
    work: ''
  };

  // Voice Profile Data
  voiceProfile = {
    voice_bio: '',
    voice_description: '',
    is_voice_primary: true
  };

  // Accessibility Preferences
  accessibilityPreferences = {
    screen_reader: 'auto',
    voice_speed: 1.0,
    voice_pitch: 1.0,
    braille_display: false,
    haptic_feedback: true,
    audio_cues: true,
    keyboard_navigation: true,
    voice_commands: true,
    high_contrast_mode: false,
    large_text_mode: false,
    preferred_language: 'es',
    voice_gender: 'neutral',
    auto_play_descriptions: true
  };

  // UI State
  currentSection = 'basic'; // basic, voice, accessibility
  isSaving = false;
  isRecordingVoice = false;
  isUploadingPhoto = false;
  uploadProgress = 0;
  
  // Form State
  errors: any = {};
  messages: string[] = [];

  // Photo Management
  photos: any[] = [];
  selectedPhotoFile: File | null = null;

  // Voice Recording
  voiceRecordingDuration = 0;
  voiceRecordingInterval: any;

  constructor(
    private voiceInterfaceService: VoiceInterfaceService,
    private accessibilityService: AccessibilityService,
    private cdr: ChangeDetectorRef
  ) {}

  async ngOnInit(): Promise<void> {
    this.setupVoiceCommands();
    this.announceToScreenReader('Gestor de perfil cargado');
    await this.loadProfile();
  }

  ngOnDestroy(): void {
    if (this.voiceRecordingInterval) {
      clearInterval(this.voiceRecordingInterval);
    }
    this.voiceInterfaceService.cleanup();
  }

  private demoProfile = {
    name: 'María García',
    birth_date: '1995-05-15',
    gender: 'female',
    looking_for: 'male',
    bio: 'Apasionada de la música y la naturaleza. Busco conexiones significativas.',
    city: 'Madrid',
    country: 'España',
    height_cm: '165',
    body_type: 'average',
    exercise: 'sometimes',
    education: 'university',
    work: 'Marketing',
    voice_profile: {
      voice_bio: '',
      voice_description: '',
      is_voice_primary: true
    },
    accessibility_preferences: {
      screen_reader: 'auto',
      voice_speed: 1.0,
      voice_pitch: 1.0,
      braille_display: false,
      haptic_feedback: true,
      audio_cues: true,
      keyboard_navigation: true,
      voice_commands: true,
      high_contrast_mode: false,
      large_text_mode: false,
      preferred_language: 'es',
      voice_gender: 'neutral',
      auto_play_descriptions: true
    },
    photos: [
      { id: '1', url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&h=400&fit=crop', isMain: true }
    ]
  };

  // Load existing profile
  async loadProfile(): Promise<void> {
    const demo = this.demoProfile;
    
    this.profileData = {
      name: demo.name,
      birth_date: demo.birth_date,
      gender: demo.gender,
      looking_for: demo.looking_for,
      bio: demo.bio,
      city: demo.city,
      country: demo.country,
      height_cm: demo.height_cm,
      body_type: demo.body_type,
      exercise: demo.exercise,
      education: demo.education,
      work: demo.work
    };

    this.voiceProfile = {
      voice_bio: demo.voice_profile?.voice_bio || '',
      voice_description: demo.voice_profile?.voice_description || '',
      is_voice_primary: demo.voice_profile?.is_voice_primary ?? true
    };

    this.accessibilityPreferences = {
      screen_reader: demo.accessibility_preferences?.screen_reader || 'auto',
      voice_speed: demo.accessibility_preferences?.voice_speed || 1.0,
      voice_pitch: demo.accessibility_preferences?.voice_pitch || 1.0,
      braille_display: demo.accessibility_preferences?.braille_display ?? false,
      haptic_feedback: demo.accessibility_preferences?.haptic_feedback ?? true,
      audio_cues: demo.accessibility_preferences?.audio_cues ?? true,
      keyboard_navigation: demo.accessibility_preferences?.keyboard_navigation ?? true,
      voice_commands: demo.accessibility_preferences?.voice_commands ?? true,
      high_contrast_mode: demo.accessibility_preferences?.high_contrast_mode ?? false,
      large_text_mode: demo.accessibility_preferences?.large_text_mode ?? false,
      preferred_language: demo.accessibility_preferences?.preferred_language || 'es',
      voice_gender: demo.accessibility_preferences?.voice_gender || 'neutral',
      auto_play_descriptions: demo.accessibility_preferences?.auto_play_descriptions ?? true
    };

    this.photos = demo.photos || [];
    
    this.cdr.detectChanges();
  }

  // Save to localStorage
  private saveToLocalStorage(): void {
    const profile = {
      ...this.profileData,
      voice_profile: this.voiceProfile,
      accessibility_preferences: this.accessibilityPreferences,
      photos: this.photos
    };
    localStorage.setItem('tinderciegos_user_profile', JSON.stringify(profile));
  }

  // Populate form with existing data
  private populateProfileForm(profile: any): void {
    // Basic profile data
    Object.keys(this.profileData).forEach(key => {
      if (profile[key] !== undefined) {
        (this.profileData as any)[key] = profile[key];
      }
    });

    // Voice profile
    if (profile.voice_profile) {
      Object.keys(this.voiceProfile).forEach(key => {
        if (profile.voice_profile[key] !== undefined) {
          (this.voiceProfile as any)[key] = profile.voice_profile[key];
        }
      });
    }

    // Accessibility preferences
    if (profile.accessibility_preferences) {
      Object.keys(this.accessibilityPreferences).forEach(key => {
        if (profile.accessibility_preferences[key] !== undefined) {
          (this.accessibilityPreferences as any)[key] = profile.accessibility_preferences[key];
        }
      });
    }

    // Photos
    if (profile.photos) {
      this.photos = profile.photos;
    }
  }

  // Navigate between sections
  navigateToSection(section: string): void {
    this.currentSection = section;
    this.announceToScreenReader(`Navegando a sección: ${this.getSectionTitle(section)}`);
    this.clearErrors();
  }

  // Save current section
  async saveCurrentSection(): Promise<void> {
    switch (this.currentSection) {
      case 'basic':
        await this.saveBasicProfile();
        break;
      case 'voice':
        await this.saveVoiceProfile();
        break;
      case 'accessibility':
        await this.saveAccessibilityPreferences();
        break;
    }
  }

  // Save basic profile information
  async saveBasicProfile(): Promise<void> {
    if (!this.validateBasicProfile()) return;

    this.isSaving = true;

    // Save to localStorage first
    this.saveToLocalStorage();

    try {
      const response = await fetch('/api/users/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.getAuthToken()}`
        },
        body: JSON.stringify(this.profileData)
      });

      if (response.ok) {
        const result = await response.json();
        this.showMessage('Perfil básico actualizado exitosamente');
        this.announceToScreenReader('Perfil básico actualizado');
        this.profileUpdated.emit(result.data);
      } else {
        this.showMessage('Perfil guardado localmente');
        this.announceToScreenReader('Perfil guardado');
      }
    } catch (error) {
      this.showMessage('Perfil guardado localmente');
      this.announceToScreenReader('Perfil guardado');
    } finally {
      this.isSaving = false;
    }
  }

  // Save voice profile
  async saveVoiceProfile(): Promise<void> {
    this.isSaving = true;

    // Save to localStorage first
    this.saveToLocalStorage();

    try {
      const response = await fetch('/api/users/voice-profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.getAuthToken()}`
        },
        body: JSON.stringify(this.voiceProfile)
      });

      if (response.ok) {
        const result = await response.json();
        this.showMessage('Perfil de voz actualizado exitosamente');
        this.announceToScreenReader('Perfil de voz actualizado');
        this.profileUpdated.emit(result.data);
      } else {
        this.showMessage('Perfil de voz guardado localmente');
        this.announceToScreenReader('Perfil de voz guardado');
      }
    } catch (error) {
      this.showMessage('Perfil de voz guardado localmente');
      this.announceToScreenReader('Perfil de voz guardado');
    } finally {
      this.isSaving = false;
    }
  }

  // Save accessibility preferences
  async saveAccessibilityPreferences(): Promise<void> {
    this.isSaving = true;

    // Save to localStorage first
    this.saveToLocalStorage();

    try {
      const response = await fetch('/api/users/accessibility-preferences', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.getAuthToken()}`
        },
        body: JSON.stringify(this.accessibilityPreferences)
      });

      if (response.ok) {
        const result = await response.json();
        this.showMessage('Preferencias de accesibilidad actualizadas');
        this.announceToScreenReader('Preferencias de accesibilidad actualizadas');
        this.profileUpdated.emit(result.data);
        
        // Apply high contrast and large text modes immediately
        this.applyAccessibilitySettings();
      } else {
        this.showMessage('Preferencias guardadas localmente');
        this.announceToScreenReader('Preferencias guardadas');
        this.applyAccessibilitySettings();
      }
    } catch (error) {
      this.showMessage('Preferencias guardadas localmente');
      this.announceToScreenReader('Preferencias guardadas');
      this.applyAccessibilitySettings();
    } finally {
      this.isSaving = false;
    }
  }

  // Start voice recording
  async startVoiceRecording(): Promise<void> {
    if (this.isRecordingVoice) return;

    try {
      this.isRecordingVoice = true;
      this.voiceRecordingDuration = 0;
      this.announceToScreenReader('Iniciando grabación de voz');

      // Start duration counter
      this.voiceRecordingInterval = setInterval(() => {
        this.voiceRecordingDuration++;
      }, 1000);

      const voiceBlob = await this.voiceInterfaceService.recordVoiceProfile(120); // Max 2 minutes

      if (this.voiceRecordingInterval) {
        clearInterval(this.voiceRecordingInterval);
      }

      if (voiceBlob) {
        await this.uploadVoiceRecording(voiceBlob);
      } else {
        this.handleError('Error grabando voz. Intenta de nuevo.');
      }
    } catch (error) {
      this.handleError('Error grabando voz');
    } finally {
      this.isRecordingVoice = false;
      this.voiceRecordingDuration = 0;
    }
  }

  // Stop voice recording
  stopVoiceRecording(): void {
    if (this.isRecordingVoice) {
      this.isRecordingVoice = false;
      if (this.voiceRecordingInterval) {
        clearInterval(this.voiceRecordingInterval);
      }
      this.voiceRecordingDuration = 0;
      this.announceToScreenReader('Grabación de voz detenida');
    }
  }

  // Upload voice recording
  async uploadVoiceRecording(audioBlob: Blob): Promise<void> {
    try {
      const formData = new FormData();
      formData.append('voice', audioBlob, 'voice-profile.webm');
      formData.append('description', this.voiceProfile.voice_description);

      const response = await fetch('/api/users/record-voice-profile', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.getAuthToken()}`
        },
        body: formData
      });

      if (response.ok) {
        const result = await response.json();
        this.showMessage('Perfil de voz grabado exitosamente');
        this.announceToScreenReader('¡Tu voz ha sido grabada y guardada!');
      } else {
        this.handleError('Error subiendo grabación de voz');
      }
    } catch (error) {
      this.handleError('Error subiendo grabación de voz');
    }
  }

  // Handle photo selection
  onPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      this.selectedPhotoFile = input.files[0];
    }
  }

  // Upload photo
  async uploadPhoto(): Promise<void> {
    if (!this.selectedPhotoFile) return;

    this.isUploadingPhoto = true;
    this.uploadProgress = 0;

    try {
      const formData = new FormData();
      formData.append('photo', this.selectedPhotoFile);
      formData.append('isMain', this.photos.length === 0 ? 'true' : 'false');

      const response = await fetch('/api/users/upload-photo', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.getAuthToken()}`
        },
        body: formData
      });

      if (response.ok) {
        const result = await response.json();
        this.photos.push(result.data);
        this.selectedPhotoFile = null;
        this.showMessage('Foto subida exitosamente');
        this.announceToScreenReader('Foto subida exitosamente');
      } else {
        this.handleError('Error subiendo foto');
      }
    } catch (error) {
      this.handleError('Error subiendo foto');
    } finally {
      this.isUploadingPhoto = false;
      this.uploadProgress = 0;
    }
  }

  // Delete photo
  async deletePhoto(photoId: number): Promise<void> {
    try {
      const response = await fetch(`/api/users/photo/${photoId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${this.getAuthToken()}`
        }
      });

      if (response.ok) {
        this.photos = this.photos.filter(photo => photo.id !== photoId);
        this.showMessage('Foto eliminada exitosamente');
        this.announceToScreenReader('Foto eliminada');
      } else {
        this.handleError('Error eliminando foto');
      }
    } catch (error) {
      this.handleError('Error eliminando foto');
    }
  }

  // Generate audio description
  async generateAudioDescription(): Promise<void> {
    try {
      this.showMessage('Generando descripción de audio...');
      
      const response = await fetch('/api/users/generate-audio-description', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.getAuthToken()}`
        }
      });

      if (response.ok) {
        const result = await response.json();
        this.showMessage('Descripción de audio generada');
        this.announceToScreenReader('Descripción de audio generada para tu perfil');
        
        // Play the generated description
        if (result.data?.audioUrl) {
          await this.voiceInterfaceService.playAudio(result.data.audioUrl);
        }
      } else {
        this.handleError('Error generando descripción de audio');
      }
    } catch (error) {
      this.handleError('Error generando descripción de audio');
    }
  }

  // Complete accessibility onboarding
  async completeOnboarding(): Promise<void> {
    try {
      const response = await fetch('/api/users/complete-accessibility-onboarding', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.getAuthToken()}`
        }
      });

      if (response.ok) {
        this.showMessage('Onboarding de accesibilidad completado');
        this.announceToScreenReader('¡Configuración de accesibilidad completada! Todo listo para usar la app');
      } else {
        this.handleError('Error completando onboarding');
      }
    } catch (error) {
      this.handleError('Error completando onboarding');
    }
  }

  // Setup voice commands
  private setupVoiceCommands(): void {
    this.voiceInterfaceService.commandRecognized.subscribe(command => {
      this.handleVoiceCommand(command);
    });
  }

  // Handle voice commands
  private handleVoiceCommand(command: any): void {
    switch (command.action) {
      case 'navigateBasic':
        this.navigateToSection('basic');
        break;
      case 'navigateVoice':
        this.navigateToSection('voice');
        break;
      case 'navigateAccessibility':
        this.navigateToSection('accessibility');
        break;
      case 'navigateDiscover':
        this.announceToScreenReader('Navegando a descubrir');
        this.close();
        break;
      case 'navigateMatches':
        this.announceToScreenReader('Navegando a matches');
        this.close();
        break;
      case 'navigateProfile':
        this.announceToScreenReader('Ya estás en perfil');
        break;
      case 'navigateVoiceSection':
        this.navigateToSection('voice');
        break;
      case 'navigateSettings':
      case 'openAccessibilitySettings':
        this.navigateToSection('accessibility');
        break;
      case 'goHome':
        this.announceToScreenReader('Navegando a inicio');
        this.close();
        break;
      case 'goBack':
        this.close();
        break;
      case 'openMenu':
        this.announceToScreenReader('Navegando a descubrir');
        this.close();
        break;
      case 'saveProfile':
        this.saveCurrentSection();
        break;
      case 'startVoiceRecording':
        if (this.currentSection === 'voice') {
          this.startVoiceRecording();
        }
        break;
      case 'stopVoiceRecording':
        this.stopVoiceRecording();
        break;
      case 'generateAudioDescription':
        this.generateAudioDescription();
        break;
      case 'completeOnboarding':
        this.completeOnboarding();
        break;
      case 'closeProfile':
        this.close();
        break;
      case 'getHelp':
        this.announceToScreenReader('Comandos disponibles en perfil: Ir a información, Ir a voz, Ir a accesibilidad, Guardar perfil, Cerrar');
        break;
      default:
        this.announceToScreenReader('Comando no reconocido en esta sección');
    }
  }

  // Validation methods
  private validateBasicProfile(): boolean {
    this.clearErrors();
    let isValid = true;

    if (!this.profileData.name.trim()) {
      this.errors.name = 'El nombre es requerido';
      isValid = false;
    }

    if (!this.profileData.birth_date) {
      this.errors.birth_date = 'La fecha de nacimiento es requerida';
      isValid = false;
    } else {
      const age = this.calculateAge(this.profileData.birth_date);
      if (age < 18 || age > 100) {
        this.errors.birth_date = 'Debes tener entre 18 y 100 años';
        isValid = false;
      }
    }

    if (!this.profileData.gender) {
      this.errors.gender = 'El género es requerido';
      isValid = false;
    }

    if (!this.profileData.looking_for) {
      this.errors.looking_for = 'Debes especificar qué buscas';
      isValid = false;
    }

    return isValid;
  }

  // Calculate age from birth date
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

  // Get section title
  getSectionTitle(section: string): string {
    const titles: { [key: string]: string } = {
      'basic': 'Información básica',
      'voice': 'Perfil de voz',
      'accessibility': 'Accesibilidad'
    };
    return titles[section] || section;
  }

  // Track by functions for ngFor
  trackByMessage(index: number, message: any): number {
    return message.id || index;
  }

  // Missing methods
  private announceToScreenReader(message: string): void {
    this.accessibilityService.announce(message);
  }

  private getAuthToken(): string {
    return localStorage.getItem('authToken') || '';
  }

  private showMessage(message: string): void {
    this.messages.push(message);
    setTimeout(() => {
      this.messages.shift();
    }, 5000);
  }

  private handleError(error: string): void {
    this.showMessage(error);
    this.announceToScreenReader(`Error: ${error}`);
  }

  private clearErrors(): void {
    this.errors = {};
  }

  // Apply accessibility settings
  private applyAccessibilitySettings(): void {
    // High contrast mode
    if (this.accessibilityPreferences.high_contrast_mode) {
      document.body.classList.add('high-contrast');
    } else {
      document.body.classList.remove('high-contrast');
    }

    // Large text mode
    if (this.accessibilityPreferences.large_text_mode) {
      document.body.classList.add('large-text');
    } else {
      document.body.classList.remove('large-text');
    }
  }

  // Close profile manager
  close(): void {
    this.closeProfile.emit();
    this.announceToScreenReader('Gestor de perfil cerrado');
  }

  // Format voice recording duration
  formatVoiceDuration(): string {
    const minutes = Math.floor(this.voiceRecordingDuration / 60);
    const seconds = this.voiceRecordingDuration % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }
}
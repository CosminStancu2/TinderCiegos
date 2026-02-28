import { Component, OnInit, OnDestroy, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { Subscription } from 'rxjs';
import { AccessibilityService } from '../services/accessibility.service';
import { VoiceInterfaceService } from '../services/voice-interface.service';

export interface NavItem {
  label: string;
  route: string;
  icon: string;
  shortcut?: string;
  voiceCommand?: string;
}

@Component({
  selector: 'app-main-nav',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './main-nav.html',
  styleUrls: ['./main-nav.scss']
})
export class MainNavComponent implements OnInit, OnDestroy {
  isMenuOpen = false;
  isVoiceListening = false;
  currentRoute = '';
  unreadMessages = 0;
  
  navItems: NavItem[] = [
    { 
      label: 'Descubrir', 
      route: '/discover', 
      icon: 'explore',
      shortcut: 'Ctrl+1',
      voiceCommand: 'descubrir'
    },
    { 
      label: 'Matches', 
      route: '/matches', 
      icon: 'favorite',
      shortcut: 'Ctrl+2',
      voiceCommand: 'matches'
    },
    { 
      label: 'Mi Perfil', 
      route: '/profile', 
      icon: 'person',
      shortcut: 'Ctrl+3',
      voiceCommand: 'mi perfil'
    },
    { 
      label: 'Voz', 
      route: '/voice-profile', 
      icon: 'mic',
      shortcut: 'Ctrl+4',
      voiceCommand: 'perfil de voz'
    },
    { 
      label: 'Accesibilidad', 
      route: '/accessibility-settings', 
      icon: 'accessibility',
      shortcut: 'Ctrl+5',
      voiceCommand: 'configuración'
    }
  ];

  private subscriptions: Subscription[] = [];

  constructor(
    private router: Router,
    private accessibilityService: AccessibilityService,
    private voiceInterfaceService: VoiceInterfaceService
  ) {}

  ngOnInit(): void {
    this.currentRoute = this.router.url;
    this.setupVoiceCommands();
    this.announceToScreenReader('Navegación principal cargada. Usa Ctrl+1 a Ctrl+5 para ir directamente a cada sección.');
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }

  @HostListener('window:keydown', ['$event'])
  handleKeyboardShortcut(event: KeyboardEvent): void {
    if (event.ctrlKey || event.metaKey) {
      const key = event.key;
      
      switch (key) {
        case '1':
          event.preventDefault();
          this.navigateTo('/discover', 'Descubrir');
          break;
        case '2':
          event.preventDefault();
          this.navigateTo('/matches', 'Matches');
          break;
        case '3':
          event.preventDefault();
          this.navigateTo('/profile', 'Mi Perfil');
          break;
        case '4':
          event.preventDefault();
          this.navigateTo('/voice-profile', 'Perfil de Voz');
          break;
        case '5':
          event.preventDefault();
          this.navigateTo('/accessibility-settings', 'Configuración de Accesibilidad');
          break;
      }
    }

    if (event.key === 'Escape' && this.isMenuOpen) {
      this.toggleMenu();
    }
  }

  toggleMenu(): void {
    this.isMenuOpen = !this.isMenuOpen;
    this.announceToScreenReader(this.isMenuOpen ? 'Menú de navegación abierto' : 'Menú de navegación cerrado');
  }

  closeMenu(): void {
    if (this.isMenuOpen) {
      this.isMenuOpen = false;
      this.announceToScreenReader('Menú cerrado');
    }
  }

  navigateTo(route: string, label: string): void {
    this.currentRoute = route;
    this.router.navigate([route]);
    this.announceToScreenReader(`Navegando a ${label}`);
    this.closeMenu();
  }

  toggleVoiceListening(): void {
    this.voiceInterfaceService.toggleContinuousMode();
    const isNowListening = !this.isVoiceListening;
    this.isVoiceListening = isNowListening;
    this.announceToScreenReader(isNowListening ? 'Escuchando comando de voz... Di una sección para navegar' : 'Escucha de voz desactivada');
  }

  private setupVoiceCommands(): void {
    this.subscriptions.push(
      this.voiceInterfaceService.commandRecognized.subscribe(command => {
        this.handleVoiceCommand(command);
      })
    );

    this.subscriptions.push(
      this.voiceInterfaceService.isListening.subscribe(listening => {
        this.isVoiceListening = listening;
      })
    );
  }

  private handleVoiceCommand(command: any): void {
    const action = command.action;
    
    const voiceMapping: { [key: string]: string } = {
      'navigateDiscover': '/discover',
      'navigateMatches': '/matches',
      'navigateProfile': '/profile',
      'navigateVoice': '/voice-profile',
      'navigateSettings': '/accessibility-settings',
      'openMenu': '/discover',
      'closeMenu': '/discover',
      'goHome': '/discover'
    };

    const route = voiceMapping[action];
    if (route) {
      const navItem = this.navItems.find(item => item.route === route);
      this.navigateTo(route, navItem?.label || 'Sección');
    }
  }

  getIconPath(icon: string): string {
    const icons: { [key: string]: string } = {
      'explore': 'M12 10.9c-.61 0-1.1.49-1.1 1.1s.49 1.1 1.1 1.1c.61 0 1.1-.49 1.1-1.1s-.49-1.1-1.1-1.1zM12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm2.19 12.19L6 18l3.81-8.19L18 6l-3.81 8.19z',
      'favorite': 'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z',
      'person': 'M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z',
      'mic': 'M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.91-3c-.49 0-.9.36-.98.85C16.52 14.2 14.47 16 12 16s-4.52-1.8-4.93-4.15c-.08-.49-.49-.85-.98-.85-.61 0-1.09.54-1 1.14.49 3 2.89 5.35 5.91 5.78V20c0 .55.45 1 1 1s1-.45 1-1v-2.08c3.02-.43 5.42-2.78 5.91-5.78.1-.6-.39-1.14-1-1.14z',
      'accessibility': 'M12 2c1.1 0 2 .9 2 2s-.9 2-2 2-2-.9-2-2 .9-2 2-2zm9 7h-6v13h-2v-6h-2v6H9V9H3V7h18v2z'
    };
    return icons[icon] || '';
  }

  private announceToScreenReader(message: string): void {
    this.accessibilityService.announce(message);
  }
}

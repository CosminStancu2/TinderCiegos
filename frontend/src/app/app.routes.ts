import { Routes } from '@angular/router';
import { LoginComponent } from './components/login.component';
import { RegisterComponent } from './components/register.component';
import { ProfileManagerComponent } from './components/profile-manager.component';
import { MatchListComponent } from './components/match-list.component';
import { ChatInterfaceComponent } from './components/chat-interface.component';
import { VoiceProfileRecorderComponent } from './components/voice-profile-recorder.component';
import { DiscoverComponent } from './components/discover.component';
import { AccessibilitySettingsComponent } from './components/accessibility-settings.component';
import { AccessibilityOnboardingComponent } from './components/accessibility-onboarding.component';
import { VoiceCommandsListComponent } from './components/voice-commands-list.component';
import { TutorialComponent } from './components/tutorial.component';

export const routes: Routes = [
  { 
    path: '', 
    redirectTo: '/tutorial', 
    pathMatch: 'full' 
  },
  { 
    path: 'tutorial', 
    component: TutorialComponent,
    title: 'Tutorial - TinderCiegos'
  },
  { 
    path: 'login', 
    component: LoginComponent,
    title: 'Iniciar Sesión - TinderCiegos'
  },
  { 
    path: 'register', 
    component: RegisterComponent,
    title: 'Registrarse - TinderCiegos'
  },
  { 
    path: 'discover', 
    component: DiscoverComponent,
    title: 'Descubrir - TinderCiegos'
  },
  { 
    path: 'profile', 
    component: ProfileManagerComponent,
    title: 'Tu Perfil - TinderCiegos'
  },
  { 
    path: 'matches', 
    component: MatchListComponent,
    title: 'Matches - TinderCiegos'
  },
  { 
    path: 'chat/:matchId', 
    component: ChatInterfaceComponent,
    title: 'Chat - TinderCiegos'
  },
  { 
    path: 'voice-profile', 
    component: VoiceProfileRecorderComponent,
    title: 'Perfil de Voz - TinderCiegos'
  },
  { 
    path: 'accessibility-settings', 
    component: AccessibilitySettingsComponent,
    title: 'Configuración de Accesibilidad - TinderCiegos'
  },
  { 
    path: 'voice-commands', 
    component: VoiceCommandsListComponent,
    title: 'Comandos de Voz - TinderCiegos'
  },
  { 
    path: 'onboarding', 
    component: AccessibilityOnboardingComponent,
    title: 'Tutorial - TinderCiegos'
  },
  { 
    path: '**', 
    redirectTo: '/discover'
  }
];

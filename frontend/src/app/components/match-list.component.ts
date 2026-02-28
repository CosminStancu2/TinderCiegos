import { Component, Input, Output, EventEmitter, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { VoiceInterfaceService } from '../services/voice-interface.service';
import { AccessibilityService } from '../services/accessibility.service';

@Component({
  selector: 'app-match-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './match-list.html',
  styleUrls: ['./match-list.scss']
})
export class MatchListComponent {
  @Output() openChat = new EventEmitter<number>();
  @Output() closeMatchList = new EventEmitter<void>();

  // Match Data
  matches: any[] = [];
  filteredMatches: any[] = [];
  
  // UI State
  currentFilter = 'all'; // all, new, favorites
  searchQuery = '';
  isLoading = false;
  selectedMatch: any = null;
  
  // Sorting and Pagination
  sortBy = 'recent'; // recent, compatible, name
  currentPage = 1;
  itemsPerPage = 10;
  
  // Voice Compatibility
  minCompatibilityScore = 0;
  
  // Accessibility
  showCompatibilityInfo = true;
  announcements: string[] = [];

  constructor(
    private voiceInterfaceService: VoiceInterfaceService,
    private accessibilityService: AccessibilityService,
    private cdr: ChangeDetectorRef,
    private router: Router
  ) {
    this.loadMatches().then(() => {
      this.setupVoiceCommands();
    });
  }

  ngOnInit(): void {
    this.announceToScreenReader('Lista de matches cargada');
  }

  ngOnDestroy(): void {
    this.voiceInterfaceService.cleanup();
  }

  private demoMatches = [
    {
      id: 1,
      user_id: 1,
      matched_user_id: 2,
      matched_at: new Date().toISOString(),
      last_interaction: new Date().toISOString(),
      status: 'active',
      matched_user: {
        id: '2',
        name: 'Carlos Martínez',
        age: 32,
        city: 'Barcelona',
        bio: 'Ingeniero de software',
        gender: 'male' as const,
        photos: ['https://randomuser.me/api/portraits/men/32.jpg']
      }
    },
    {
      id: 2,
      user_id: 1,
      matched_user_id: 3,
      matched_at: new Date(Date.now() - 86400000).toISOString(),
      last_interaction: new Date(Date.now() - 3600000).toISOString(),
      status: 'active',
      matched_user: {
        id: '3',
        name: 'Lucía Fernández',
        age: 25,
        city: 'Valencia',
        bio: 'Estudiante de arquitectura',
        gender: 'female' as const,
        photos: ['https://randomuser.me/api/portraits/women/68.jpg']
      }
    },
    {
      id: 3,
      user_id: 1,
      matched_user_id: 5,
      matched_at: new Date(Date.now() - 172800000).toISOString(),
      last_interaction: new Date(Date.now() - 7200000).toISOString(),
      status: 'active',
      matched_user: {
        id: '5',
        name: 'Sofia Reyes',
        age: 29,
        city: 'Bilbao',
        bio: 'Doctora',
        gender: 'female' as const,
        photos: ['https://randomuser.me/api/portraits/women/90.jpg']
      }
    }
  ];

  // Load matches from API
  async loadMatches(): Promise<void> {
    this.isLoading = true;

    try {
      const response = await fetch('/api/matches', {
        headers: {
          'Authorization': `Bearer ${this.getAuthToken()}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        this.matches = data.data || [];
      } else {
        this.matches = this.demoMatches;
      }
    } catch (error) {
      this.matches = this.demoMatches;
    }

    this.filteredMatches = [...this.matches];
    this.applyCurrentFilter();
    this.announceMatchesCount();
    this.isLoading = false;
    this.cdr.detectChanges();
  }

  // Refresh matches
  async refreshMatches(): Promise<void> {
    this.announceToScreenReader('Actualizando lista de matches');
    await this.loadMatches();
  }

  // Filter matches
  filterMatches(filter: string): void {
    this.currentFilter = filter;
    this.currentPage = 1;
    this.applyCurrentFilter();
    this.announceToScreenReader(`Filtrando por: ${this.getFilterName(filter)}`);
  }

  // Apply current filter
  private applyCurrentFilter(): void {
    switch (this.currentFilter) {
      case 'new':
        this.filteredMatches = this.matches.filter(match => 
          this.isNewMatch(match)
        );
        break;
      case 'favorites':
        this.filteredMatches = this.matches.filter(match => 
          this.isFavoriteMatch(match)
        );
        break;
      case 'all':
      default:
        this.filteredMatches = [...this.matches];
        break;
    }

    // Apply search filter if exists
    if (this.searchQuery.trim()) {
      this.filteredMatches = this.filteredMatches.filter(match =>
        match.matched_user?.name?.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        match.matched_user?.bio?.toLowerCase().includes(this.searchQuery.toLowerCase())
      );
    }

    // Apply compatibility filter
    if (this.minCompatibilityScore > 0) {
      this.filteredMatches = this.filteredMatches.filter(match =>
        (match.voice_compatibility_score || 0) >= this.minCompatibilityScore
      );
    }

    // Apply sorting
    this.applySorting();
  }

  // Sort matches
  sortMatches(sortBy: string): void {
    this.sortBy = sortBy;
    this.applySorting();
    this.announceToScreenReader(`Ordenado por: ${this.getSortName(sortBy)}`);
  }

  // Apply current sorting
  private applySorting(): void {
    switch (this.sortBy) {
      case 'recent':
        this.filteredMatches.sort((a, b) => 
          new Date(b.matched_at).getTime() - new Date(a.matched_at).getTime()
        );
        break;
      case 'compatible':
        this.filteredMatches.sort((a, b) => 
          (b.voice_compatibility_score || 0) - (a.voice_compatibility_score || 0)
        );
        break;
      case 'name':
        this.filteredMatches.sort((a, b) => 
          (a.matched_user?.name || '').localeCompare(b.matched_user?.name || '')
        );
        break;
    }
  }

  // Search matches
  searchMatches(query: string): void {
    this.searchQuery = query;
    this.currentPage = 1;
    this.applyCurrentFilter();
  }

  // Open chat with match
  openMatchChat(matchId: number): void {
    this.announceToScreenReader('Abriendo chat');
    this.router.navigate(['/chat', matchId]);
  }

  // View match details
  selectMatch(match: any): void {
    this.selectedMatch = match;
    this.announceMatchDetails(match);
  }

  // Close match details
  closeMatchDetails(): void {
    this.selectedMatch = null;
  }

  // Go back to discover
  goBackToDiscover(): void {
    this.router.navigate(['/discover']);
  }

  // Toggle favorite status
  toggleFavorite(match: any): void {
    // In a real app, this would update the backend
    const isFavorite = !match.is_favorite;
    match.is_favorite = isFavorite;
    
    this.announceToScreenReader(
      isFavorite ? `${match.matched_user.name} añadido a favoritos` : 
      `${match.matched_user.name} eliminado de favoritos`
    );
  }

  // Block match
  async blockMatch(match: any): Promise<void> {
    try {
      this.announceToScreenReader(`Bloqueando a ${match.matched_user.name}`);

      const response = await fetch(`/api/matches/block/${match.user_id}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.getAuthToken()}`
        }
      });

      if (response.ok) {
        this.matches = this.matches.filter(m => m.id !== match.id);
        this.applyCurrentFilter();
        this.announceToScreenReader(`${match.matched_user.name} ha sido bloqueado`);
      } else {
        this.handleError('Error bloqueando usuario');
      }
    } catch (error) {
      this.handleError('Error bloqueando usuario');
    }
  }

  // Report match
  async reportMatch(match: any): Promise<void> {
    // In a real app, this would show a modal with report options
    const reason = prompt('Motivo del reporte:');
    
    if (reason) {
      try {
        this.announceToScreenReader(`Reportando a ${match.matched_user.name}`);

        const response = await fetch(`/api/matches/report/${match.user_id}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.getAuthToken()}`
          },
          body: JSON.stringify({ reason })
        });

        if (response.ok) {
          this.announceToScreenReader(`${match.matched_user.name} ha sido reportado`);
        } else {
          this.handleError('Error reportando usuario');
        }
      } catch (error) {
        this.handleError('Error reportando usuario');
      }
    }
  }

  // Play voice profile
  async playVoiceProfile(match: any): Promise<void> {
    if (!match.voice_profile?.voice_bio_url) {
      this.announceToScreenReader('Este perfil no tiene muestra de voz');
      return;
    }

    try {
      this.announceToScreenReader(`Reproduciendo voz de ${match.matched_user.name}`);
      await this.voiceInterfaceService.playAudio(match.voice_profile.voice_bio_url);
    } catch (error) {
      this.handleError('Error reproduciendo voz');
    }
  }

  // Get compatibility color
  getCompatibilityColor(score: number): string {
    if (score >= 80) return '#00b894'; // Green
    if (score >= 60) return '#fdcb6e'; // Yellow
    if (score >= 40) return '#fd9644'; // Orange
    return '#d63031'; // Red
  }

  // Get compatibility label
  getCompatibilityLabel(score: number): string {
    if (score >= 80) return 'Muy compatible';
    if (score >= 60) return 'Compatible';
    if (score >= 40) return 'Moderadamente compatible';
    return 'Poco compatible';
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
      case 'openMatch':
        if (this.filteredMatches.length > 0) {
          this.selectMatch(this.filteredMatches[0]);
        } else {
          this.announceToScreenReader('No hay matches disponibles');
        }
        break;
      
      case 'nextMatch':
        this.selectNextMatch();
        break;
      
      case 'previousMatch':
        this.selectPreviousMatch();
        break;
      
      case 'openChat':
        if (this.selectedMatch) {
          this.openMatchChat(this.selectedMatch.id);
        } else if (this.filteredMatches.length > 0) {
          this.openMatchChat(this.filteredMatches[0].id);
        }
        break;
      
      case 'favoriteMatch':
        if (this.selectedMatch) {
          this.toggleFavorite(this.selectedMatch);
        }
        break;
      
      case 'filterNew':
        this.filterMatches('new');
        break;
      
      case 'filterAll':
        this.filterMatches('all');
        break;
      
      case 'sortByRecent':
        this.sortMatches('recent');
        break;
      
      case 'sortByCompatible':
        this.sortMatches('compatible');
        break;
      
      case 'search':
        // Would need voice-to-text implementation
        this.announceToScreenReader('Dime el nombre o palabra a buscar');
        break;
      
      case 'refresh':
        this.refreshMatches();
        break;
      
      case 'closeList':
        this.closeMatchList.emit();
        break;
    }
  }

  // Select next match
  private selectNextMatch(): void {
    if (this.filteredMatches.length === 0) return;
    
    const currentIndex = this.selectedMatch ? 
      this.filteredMatches.findIndex(m => m.id === this.selectedMatch.id) : -1;
    
    const nextIndex = currentIndex < this.filteredMatches.length - 1 ? currentIndex + 1 : 0;
    this.selectMatch(this.filteredMatches[nextIndex]);
  }

  // Select previous match
  private selectPreviousMatch(): void {
    if (this.filteredMatches.length === 0) return;
    
    const currentIndex = this.selectedMatch ? 
      this.filteredMatches.findIndex(m => m.id === this.selectedMatch.id) : 0;
    
    const prevIndex = currentIndex > 0 ? currentIndex - 1 : this.filteredMatches.length - 1;
    this.selectMatch(this.filteredMatches[prevIndex]);
  }

  // Check if match is new
  isNewMatch(match: any): boolean {
    const matchTime = new Date(match.matched_at);
    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    return matchTime > dayAgo;
  }

  // Check if match is favorite
  private isFavoriteMatch(match: any): boolean {
    return match.is_favorite;
  }

  // Get matches for current page
  get currentMatches(): any[] {
    const start = (this.currentPage - 1) * this.itemsPerPage;
    const end = start + this.itemsPerPage;
    return this.filteredMatches.slice(start, end);
  }

  // Get total pages
  get totalPages(): number {
    return Math.ceil(this.filteredMatches.length / this.itemsPerPage);
  }

  // Go to page
  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.announceToScreenReader(`Página ${page} de ${this.totalPages}`);
    }
  }

  // Utility methods
  private getFilterName(filter: string): string {
    const names: { [key: string]: string } = {
      'all': 'Todos',
      'new': 'Nuevos',
      'favorites': 'Favoritos'
    };
    return names[filter] || filter;
  }

  private getSortName(sort: string): string {
    const names: { [key: string]: string } = {
      'recent': 'Más recientes',
      'compatible': 'Más compatibles',
      'name': 'Nombre'
    };
    return names[sort] || sort;
  }

  private announceMatchesCount(): void {
    const count = this.filteredMatches.length;
    this.announceToScreenReader(`${count} matches encontrados`);
  }

  private announceMatchDetails(match: any): void {
    const name = match.matched_user?.name || 'Desconocido';
    const age = match.matched_user?.age || '';
    const compatibility = match.voice_compatibility_score || 0;
    
    let announcement = `${name}`;
    if (age) announcement += `, ${age} años`;
    if (compatibility > 0) {
      announcement += `. Compatibilidad de voz: ${Math.round(compatibility)}%`;
    }
    
    this.announceToScreenReader(announcement);
  }

  private getAuthToken(): string {
    return localStorage.getItem('authToken') || '';
  }

  private announceToScreenReader(message: string): void {
    this.accessibilityService.announce(message);
    this.announcements.push(message);
    
    // Keep only last 10 announcements
    if (this.announcements.length > 10) {
      this.announcements.shift();
    }
  }

  private handleError(error: string): void {
    this.announceToScreenReader(`Error: ${error}`);
    console.error(error);
  }

  public getMainPhotoUrl(photos: any[]): string {
    if (!photos || photos.length === 0) {
      return '';
    }
    const mainPhoto = photos.find(p => p.is_main);
    return mainPhoto?.photo_url || photos[0].photo_url;
  }

  // Format match time
  formatMatchTime(timestamp: string): string {
    const date = new Date(timestamp);
    const now = new Date();
    const hoursDiff = (now.getTime() - date.getTime()) / (1000 * 60 * 60);

    if (hoursDiff < 1) {
      const minutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
      return `hace ${minutes} minuto${minutes !== 1 ? 's' : ''}`;
    } else if (hoursDiff < 24) {
      return `hace ${Math.floor(hoursDiff)} hora${hoursDiff >= 2 ? 's' : ''}`;
    } else if (hoursDiff < 168) { // 7 days
      const days = Math.floor(hoursDiff / 24);
      return `hace ${days} día${days !== 1 ? 's' : ''}`;
    } else {
      return date.toLocaleDateString('es-ES', { 
        day: 'numeric', 
        month: 'short',
        year: 'numeric'
      });
    }
  }

  // Track by functions for ngFor
  trackByMatchId(index: number, match: any): number {
    return match.id || index;
  }

  trackByAnnouncement(index: number, announcement: string): number {
    return announcement ? announcement.length : index;
  }

  // Math access for templates
  get Math(): typeof Math {
    return Math;
  }

  // $any type casting for templates
  $any(value: any): any {
    return value;
  }

  // Helper methods for templates
  getMainPhoto(photos: any[]): string {
    if (!photos || photos.length === 0) return '';
    const mainPhoto = photos.find((p: any) => p.is_main);
    return mainPhoto?.photo_url || photos[0]?.photo_url || '';
  }

  // Get match aria label for accessibility
  getMatchAriaLabel(match: any): string {
    const name = match.matched_user?.name || 'Desconocido';
    const age = match.matched_user?.age ? `, ${match.matched_user.age} años` : '';
    const compatibility = match.voice_compatibility_score ? 
      `. Compatibilidad de voz: ${Math.round(match.voice_compatibility_score)}%` : '';
    const time = this.formatMatchTime(match.matched_at);
    
    return `Match con ${name}${age}${compatibility}. Conectado ${time}`;
  }

  // Get initials for avatar
  getInitials(name: string): string {
    if (!name) return '?';
    return name.split(' ')
      .map(word => word.charAt(0).toUpperCase())
      .join('')
      .substring(0, 2);
  }
}
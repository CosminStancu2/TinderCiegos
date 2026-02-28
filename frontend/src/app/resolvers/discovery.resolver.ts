import { Injectable } from '@angular/core';
import { Resolve } from '@angular/router';
import { Observable, of, from } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { MatchService } from '../services/match.service';
import { DiscoverProfile } from '../components/discover.component';

@Injectable({
  providedIn: 'root'
})
export class DiscoveryResolver implements Resolve<DiscoverProfile[]> {
  constructor(private matchService: MatchService) {}

  resolve(): Observable<DiscoverProfile[]> {
    return from(this.matchService.getDiscoveryProfiles()).pipe(
      map((response: any) => {
        if (response.success && response.data?.profiles) {
          return response.data.profiles as DiscoverProfile[];
        }
        return [];
      }),
      catchError(() => of([]))
    );
  }
}

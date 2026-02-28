import { Injectable } from '@angular/core';
import { Resolve } from '@angular/router';
import { Observable, of, from } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { MatchService, Match } from '../services/match.service';

@Injectable({
  providedIn: 'root'
})
export class MatchesResolver implements Resolve<Match[]> {
  constructor(private matchService: MatchService) {}

  resolve(): Observable<Match[]> {
    return from(this.matchService.getMatches()).pipe(
      map((response: any) => {
        if (response.success && response.data?.matches) {
          return response.data.matches;
        }
        return [];
      }),
      catchError(() => of([]))
    );
  }
}

import { Injectable } from '@angular/core';
import { Resolve } from '@angular/router';
import { Observable, of, from } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { UserService, UserProfile, UserSettings } from '../services/user.service';

export interface ProfileData {
  profile: UserProfile | null;
  settings: UserSettings | null;
}

@Injectable({
  providedIn: 'root'
})
export class ProfileResolver implements Resolve<ProfileData> {
  constructor(private userService: UserService) {}

  resolve(): Observable<ProfileData> {
    return from(this.userService.getMyProfile()).pipe(
      map((response: any) => {
        if (response.success && response.data?.profile) {
          return {
            profile: response.data.profile,
            settings: response.data.settings || null
          };
        }
        return { profile: null, settings: null };
      }),
      catchError(() => of({ profile: null, settings: null }))
    );
  }
}

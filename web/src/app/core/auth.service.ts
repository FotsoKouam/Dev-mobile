import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap, catchError, of, throwError } from 'rxjs';
import { API_CONFIG } from './api.config';
import { SessionService, AuthSessionData } from './session.service';

export interface LoginPayload {
  email: string;
  password?: string;
}

export interface UserProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  authMethod: 'google' | 'password';
  lastLoginAt: string | null;
  assignments: {
    id: string;
    role: { id: string; code: string; name: string };
    school?: { id: string; name: string } | null;
    program?: { id: string; name: string } | null;
  }[];
  permissions: string[];
}

export interface RefreshResponse {
  accessToken: string;
  refreshToken: string;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(API_CONFIG);
  private readonly sessionService = inject(SessionService);
  private readonly router = inject(Router);

  private get baseUrl(): string {
    return this.config.apiUrl.replace(/\/+$/, '');
  }

  login(payload: LoginPayload): Observable<AuthSessionData> {
    return this.http
      .post<AuthSessionData>(`${this.baseUrl}/api/auth/login`, payload)
      .pipe(
        tap((res) => {
          this.sessionService.saveSession(res);
        }),
      );
  }

  loginWithGoogle(idToken: string): Observable<AuthSessionData> {
    return this.http
      .post<AuthSessionData>(`${this.baseUrl}/api/auth/google`, { idToken })
      .pipe(
        tap((res) => {
          this.sessionService.saveSession(res);
        }),
      );
  }

  refresh(refreshToken: string): Observable<RefreshResponse> {
    return this.http
      .post<RefreshResponse>(`${this.baseUrl}/api/auth/refresh`, { refreshToken })
      .pipe(
        tap((res) => {
          this.sessionService.updateTokens(res.accessToken, res.refreshToken);
        }),
      );
  }

  getProfile(): Observable<UserProfile> {
    return this.http.get<UserProfile>(`${this.baseUrl}/api/auth/me`);
  }

  logout(): Observable<void> {
    return this.http
      .post<void>(`${this.baseUrl}/api/auth/logout`, {})
      .pipe(
        catchError(() => of(undefined)),
        tap(() => {
          this.sessionService.clearSession();
          this.router.navigate(['/login']);
        }),
      );
  }
}


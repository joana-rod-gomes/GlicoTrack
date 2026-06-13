import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, tap, catchError, of } from 'rxjs';
import { ApiService } from './api.service';
import { LoginResponse, User } from '../../shared/models/user.model';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(ApiService);
  private readonly tokenKey = 'token';
  private readonly userKey = 'user';
  private readonly roleKey = 'role';

  login(email: string, password: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.api.baseUrl}/api/auth/login`, { email, password }).pipe(
      tap((response) => this.saveSession(response.token, response.user))
    );
  }

  forgotPassword(email: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.api.baseUrl}/api/auth/forgot-password`, { email });
  }

  resetPassword(token: string, password: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(
      `${this.api.baseUrl}/api/auth/reset-password/${encodeURIComponent(token)}`,
      { password }
    );
  }

  changePassword(currentPassword: string, newPassword: string): Observable<{ message: string }> {
    return this.http.patch<{ message: string }>(`${this.api.baseUrl}/api/auth/change-password`, {
      currentPassword,
      newPassword
    });
  }

  logout(): void {
  const token = this.getToken();

  if (token) {
    this.http.post(
      `${this.api.baseUrl}/api/auth/logout`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    ).pipe(
      catchError(() => of(null))
    ).subscribe();
  }

  localStorage.removeItem(this.tokenKey);
  localStorage.removeItem(this.userKey);
  localStorage.removeItem(this.roleKey);
}

  getToken(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  getUser(): User | null {
    const raw = localStorage.getItem(this.userKey);
    return raw ? JSON.parse(raw) as User : null;
  }

  getRole(): string | null {
    return localStorage.getItem(this.roleKey) || this.getUser()?.role || null;
  }

  isAuthenticated(): boolean {
    return Boolean(this.getToken());
  }

  isAdmin(): boolean {
    return this.getRole() === 'admin';
  }

  isMedico(): boolean {
    return this.getRole() === 'medico';
  }

  private saveSession(token: string, user: User): void {
    localStorage.setItem(this.tokenKey, token);
    localStorage.setItem(this.userKey, JSON.stringify(user));
    localStorage.setItem(this.roleKey, user.role);
  }
}

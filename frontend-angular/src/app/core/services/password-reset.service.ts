import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class PasswordResetService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(ApiService);

  redefinirPassword(token: string, novaPassword: string, confirmarPassword: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.api.baseUrl}/api/auth/reset-password`, {
      token,
      novaPassword,
      confirmarPassword
    });
  }
}

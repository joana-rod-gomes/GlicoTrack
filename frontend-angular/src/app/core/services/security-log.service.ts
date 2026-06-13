import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class SecurityLogService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(ApiService);

  private getHeaders() {
    const token = localStorage.getItem('token') || '';

    return new HttpHeaders({
      Authorization: `Bearer ${token}`
    });
  }

  list(): Observable<any[]> {
    return this.http.get<any[]>(`${this.api.baseUrl}/api/security-logs`, {
      headers: this.getHeaders()
    });
  }
}
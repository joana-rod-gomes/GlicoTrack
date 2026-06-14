import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { SecurityLog } from '../../shared/models/security-log.model';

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

  list(): Observable<SecurityLog[]> {
    return this.http.get<SecurityLog[]>(`${this.api.baseUrl}/api/security-logs`, {
      headers: this.getHeaders()
    });
  }
}

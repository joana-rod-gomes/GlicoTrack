import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { SecurityLog } from '../../shared/models/security-log.model';

@Injectable({ providedIn: 'root' })
export class SecurityLogService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(ApiService);

  list(limit = 100): Observable<SecurityLog[]> {
    return this.http.get<SecurityLog[]>(`${this.api.baseUrl}/api/security-logs?limit=${limit}`);
  }
}

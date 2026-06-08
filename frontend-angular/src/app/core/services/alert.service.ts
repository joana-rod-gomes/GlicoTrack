import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { DiabetesAlert } from '../../shared/models/alert.model';

@Injectable({ providedIn: 'root' })
export class AlertService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(ApiService);

  list(): Observable<DiabetesAlert[]> {
    return this.http.get<DiabetesAlert[]>(`${this.api.baseUrl}/api/alertas`);
  }
}

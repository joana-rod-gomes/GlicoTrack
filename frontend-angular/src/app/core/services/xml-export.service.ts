import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class XmlExportService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(ApiService);

  exportPatient(patientId: string): Observable<string> {
    return this.http.get(`${this.api.baseUrl}/api/export/paciente/${encodeURIComponent(patientId)}/xml`, {
      responseType: 'text'
    });
  }
}

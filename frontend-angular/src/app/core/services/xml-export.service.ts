import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs';
import { ApiService } from './api.service';
import { PacienteAutocompleteItem } from '../../shared/components/paciente-autocomplete/paciente-autocomplete.component';

@Injectable({ providedIn: 'root' })
export class XmlExportService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(ApiService);

  exportPatient(patientId: string): Observable<string> {
    return this.http.get(`${this.api.baseUrl}/api/export/paciente/${encodeURIComponent(patientId)}/xml`, {
      responseType: 'text'
    });
  }

  getPatients(): Observable<PacienteAutocompleteItem[]> {
    return this.http.get<any[]>(`${this.api.baseUrl}/api/pacientes`).pipe(
      map((pacientes) => pacientes.map((paciente) => ({
        id: String(paciente._id || paciente.id || ''),
        nome: paciente.userId?.name || paciente.nome || 'Paciente',
        email: paciente.userId?.email || paciente.email || ''
      })))
    );
  }
}

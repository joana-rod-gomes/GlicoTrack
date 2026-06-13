import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AdministracaoInsulina } from '../../shared/models/administracao-insulina.model';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class InsulinaService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(ApiService);

  getAdministracoesPorPaciente(pacienteId: string): Observable<AdministracaoInsulina[]> {
    return this.http.get<AdministracaoInsulina[]>(
      `${this.api.baseUrl}/api/insulina/paciente/${pacienteId}`
    );
  }
}

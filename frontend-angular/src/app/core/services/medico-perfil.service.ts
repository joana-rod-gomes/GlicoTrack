import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  AlterarPasswordPayload,
  AtualizarPerfilMedicoPayload,
  PerfilMedico
} from '../../shared/models/medico-perfil.model';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class MedicoPerfilService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(ApiService);
  private readonly url = `${this.api.baseUrl}/api/medico/perfil`;

  getPerfil(): Observable<PerfilMedico> {
    return this.http.get<PerfilMedico>(this.url);
  }

  atualizarPerfil(payload: AtualizarPerfilMedicoPayload): Observable<PerfilMedico> {
    return this.http.put<PerfilMedico>(this.url, payload);
  }

  alterarPassword(payload: AlterarPasswordPayload): Observable<{ message: string }> {
    return this.http.put<{ message: string }>(`${this.url}/password`, payload);
  }
}

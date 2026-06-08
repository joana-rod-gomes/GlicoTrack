import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { PerfilMedico } from '../../shared/models/medico-perfil.model';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class MedicoPerfilService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(ApiService);
  private readonly url = `${this.api.baseUrl}/api/medico/perfil`;

  getPerfil(): Observable<PerfilMedico> {
    return this.http.get<PerfilMedico>(this.url);
  }

  enviarLinkAlteracaoPassword(): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.url}/password-reset-link`, {});
  }
}

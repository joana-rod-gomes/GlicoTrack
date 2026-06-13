import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  GerarXmlPayload,
  GerarXmlResponse,
  ImportarFicheiroXmlResponse,
  PacienteExportacao
} from '../../shared/models/medico-exportacao-xml.model';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class MedicoExportacaoXmlService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(ApiService);
  private readonly url = `${this.api.baseUrl}/api/medico/exportacao-xml`;

  getPacientes(): Observable<PacienteExportacao[]> {
    return this.http.get<PacienteExportacao[]>(`${this.url}/pacientes`);
  }

  gerarXml(payload: GerarXmlPayload): Observable<GerarXmlResponse> {
    return this.http.post<GerarXmlResponse>(`${this.url}/gerar`, payload);
  }

  importarFicheiroXml(ficheiro: File, pacienteId: string): Observable<ImportarFicheiroXmlResponse> {
    const formData = new FormData();
    formData.append('ficheiro', ficheiro);
    formData.append('pacienteId', pacienteId);
    return this.http.post<ImportarFicheiroXmlResponse>(`${this.url}/importar-ficheiro`, formData);
  }

}

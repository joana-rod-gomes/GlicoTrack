import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  AtividadeFisicaFiltros,
  AtividadeFisicaPaciente
} from '../../shared/models/atividade-fisica.model';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class AtividadeFisicaService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(ApiService);

  getAtividadesPorPaciente(
    pacienteId: string,
    filtros: AtividadeFisicaFiltros = {}
  ): Observable<AtividadeFisicaPaciente[]> {
    let params = new HttpParams();
    if (filtros.dataInicio) params = params.set('dataInicio', `${filtros.dataInicio}T00:00:00`);
    if (filtros.dataFim) params = params.set('dataFim', `${filtros.dataFim}T23:59:59.999`);
    if (filtros.tipoAtividade) params = params.set('tipoAtividade', filtros.tipoAtividade);
    if (filtros.intensidade) params = params.set('intensidade', filtros.intensidade);

    return this.http.get<AtividadeFisicaPaciente[]>(
      `${this.api.baseUrl}/api/atividades/paciente/${pacienteId}`,
      { params }
    );
  }
}

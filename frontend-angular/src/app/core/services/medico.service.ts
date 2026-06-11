import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  AlertaPaciente,
  AtividadePaciente,
  InsulinaPaciente,
  MedicoPacienteDetalhes,
  RefeicaoPaciente,
  ResumoPaciente
} from '../../shared/models/medico-paciente-detalhes.model';
import { MedicoPaciente } from '../../shared/models/medico-paciente.model';
import { AlertaClinico, AlertaFiltros } from '../../shared/models/alerta-clinico.model';
import {
  ObservacaoPlano,
  PlanoRefeicoesPaciente,
  ResumoPlanoRefeicoes
} from '../../shared/models/medico-plano-refeicoes.model';
import { ApiService } from './api.service';
import {
  GuardarPlanoRefeicoesPayload,
  PlanoRefeicoesDetalhe,
  PlanoRefeicoesFiltros,
  PlanoRefeicoesResumo
} from '../../shared/models/medico-planos-refeicoes.model';
import {
  CriarRecomendacaoClinicaPayload,
  RecomendacaoClinica
} from '../../shared/models/recomendacao-clinica.model';

@Injectable({ providedIn: 'root' })
export class MedicoService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(ApiService);
  private readonly pacientesUrl = `${this.api.baseUrl}/api/medico/pacientes`;
  private readonly alertasUrl = `${this.api.baseUrl}/api/medico/alertas`;
  private readonly planosUrl = `${this.api.baseUrl}/api/medico/planos-refeicoes`;
  private readonly recomendacoesUrl = `${this.api.baseUrl}/api/medico/recomendacoes`;

  getPacientesDoMedico(): Observable<MedicoPaciente[]> {
    return this.http.get<MedicoPaciente[]>(this.pacientesUrl);
  }

  getPacienteById(id: string): Observable<MedicoPacienteDetalhes> {
    return this.http.get<MedicoPacienteDetalhes>(`${this.pacientesUrl}/${id}`);
  }

  getResumoPaciente(id: string): Observable<ResumoPaciente> {
    return this.http.get<ResumoPaciente>(`${this.pacientesUrl}/${id}/resumo`);
  }

  getAlertasPaciente(id: string): Observable<AlertaPaciente[]> {
    return this.http.get<AlertaPaciente[]>(`${this.pacientesUrl}/${id}/alertas`);
  }

  getRefeicoesPaciente(id: string): Observable<RefeicaoPaciente[]> {
    return this.http.get<RefeicaoPaciente[]>(`${this.pacientesUrl}/${id}/refeicoes`);
  }

  getInsulinaPaciente(id: string): Observable<InsulinaPaciente[]> {
    return this.http.get<InsulinaPaciente[]>(`${this.pacientesUrl}/${id}/insulina`);
  }

  getAtividadesPaciente(id: string): Observable<AtividadePaciente[]> {
    return this.http.get<AtividadePaciente[]>(`${this.pacientesUrl}/${id}/atividades`);
  }

  exportarPacienteXML(id: string): Observable<string> {
    return this.http.get(`${this.pacientesUrl}/${id}/export/xml`, { responseType: 'text' });
  }

  getPlanoRefeicoesPaciente(id: string): Observable<PlanoRefeicoesPaciente | null> {
    return this.http.get<PlanoRefeicoesPaciente | null>(`${this.pacientesUrl}/${id}/plano-refeicoes`);
  }

  getResumoPlanoRefeicoes(id: string): Observable<ResumoPlanoRefeicoes | null> {
    return this.http.get<ResumoPlanoRefeicoes | null>(`${this.pacientesUrl}/${id}/plano-refeicoes/resumo`);
  }

  getObservacoesPlano(id: string): Observable<ObservacaoPlano[]> {
    return this.http.get<ObservacaoPlano[]>(`${this.pacientesUrl}/${id}/plano-refeicoes/observacoes`);
  }

  guardarObservacaoPlano(id: string, observacao: string): Observable<ObservacaoPlano> {
    return this.http.post<ObservacaoPlano>(
      `${this.pacientesUrl}/${id}/plano-refeicoes/observacoes`,
      { observacao }
    );
  }

  exportarPlanoRefeicoesXML(id: string): Observable<string> {
    return this.http.get(`${this.pacientesUrl}/${id}/plano-refeicoes/export/xml`, { responseType: 'text' });
  }

  getAlertasClinicos(filtros?: AlertaFiltros): Observable<AlertaClinico[]> {
    let params = new HttpParams();

    if (filtros?.pacienteId) params = params.set('pacienteId', filtros.pacienteId);
    if (filtros?.tipoAlerta) params = params.set('tipoAlerta', filtros.tipoAlerta);
    if (filtros?.gravidade) params = params.set('gravidade', filtros.gravidade);
    if (filtros?.estado) params = params.set('estado', filtros.estado);

    return this.http.get<AlertaClinico[]>(this.alertasUrl, { params });
  }

  marcarAlertaComoVisto(alertaId: string): Observable<AlertaClinico> {
    return this.http.patch<AlertaClinico>(`${this.alertasUrl}/${alertaId}/visto`, { visualizado: true });
  }

  getRecomendacoesPaciente(pacienteId: string): Observable<RecomendacaoClinica[]> {
    return this.http.get<RecomendacaoClinica[]>(`${this.recomendacoesUrl}/paciente/${pacienteId}`);
  }

  criarRecomendacaoPaciente(
    pacienteId: string,
    payload: CriarRecomendacaoClinicaPayload
  ): Observable<RecomendacaoClinica> {
    return this.http.post<RecomendacaoClinica>(`${this.recomendacoesUrl}/paciente/${pacienteId}`, payload);
  }

  getPlanosRefeicoes(filtros?: PlanoRefeicoesFiltros): Observable<PlanoRefeicoesResumo[]> {
    let params = new HttpParams();
    if (filtros?.pacienteId) params = params.set('pacienteId', filtros.pacienteId);
    if (filtros?.estado) params = params.set('estado', filtros.estado);
    if (filtros?.avaliacaoGlobal) params = params.set('avaliacaoGlobal', filtros.avaliacaoGlobal);
    return this.http.get<PlanoRefeicoesResumo[]>(this.planosUrl, { params });
  }

  getPlanosDoPaciente(pacienteId: string): Observable<PlanoRefeicoesResumo[]> {
    return this.http.get<PlanoRefeicoesResumo[]>(`${this.pacientesUrl}/${pacienteId}/planos`);
  }

  getPlanoRefeicoesById(id: string): Observable<PlanoRefeicoesDetalhe> {
    return this.http.get<PlanoRefeicoesDetalhe>(`${this.planosUrl}/${id}`);
  }

  criarPlanoRefeicoes(payload: GuardarPlanoRefeicoesPayload): Observable<PlanoRefeicoesDetalhe> {
    return this.http.post<PlanoRefeicoesDetalhe>(this.planosUrl, payload);
  }

  criarPlanoDoPaciente(pacienteId: string, payload: GuardarPlanoRefeicoesPayload): Observable<{ id: string }> {
    return this.http.post<{ id: string }>(`${this.pacientesUrl}/${pacienteId}/planos`, payload);
  }

  editarPlanoRefeicoes(id: string, payload: GuardarPlanoRefeicoesPayload): Observable<PlanoRefeicoesDetalhe> {
    return this.http.put<PlanoRefeicoesDetalhe>(`${this.planosUrl}/${id}`, payload);
  }

  exportarPlanoPorIdXML(id: string): Observable<string> {
    return this.http.get(`${this.planosUrl}/${id}/export/xml`, { responseType: 'text' });
  }
}

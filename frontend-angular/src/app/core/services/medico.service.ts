import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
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
import { HistoricoAlimentarDia } from '../../shared/models/historico-alimentar.model';
import { HistoricoAlimentarClinico } from '../../shared/models/historico-alimentar-clinico.model';
import { ResumoClinicoPaciente } from '../../shared/models/resumo-clinico-paciente.model';


@Injectable({ providedIn: 'root' })
export class MedicoService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(ApiService);
  private readonly pacientesUrl = `${this.api.baseUrl}/api/medico/pacientes`;
  private readonly alertasUrl = `${this.api.baseUrl}/api/medico/alertas`;
  private readonly planosUrl = `${this.api.baseUrl}/api/medico/planos-refeicoes`;

  getPacientesDoMedico(): Observable<MedicoPaciente[]> {
    return this.http.get<MedicoPaciente[]>(this.pacientesUrl);
  }

  getPacienteById(id: string): Observable<MedicoPacienteDetalhes> {
    const url = `${this.pacientesUrl}/${id}`;
    return this.http.get<MedicoPacienteDetalhes>(url);
  }

  getResumoPaciente(id: string): Observable<ResumoPaciente> {
    return this.http.get<ResumoPaciente>(`${this.pacientesUrl}/${id}/resumo`);
  }

  getResumoClinico(
    id: string,
    periodo: string,
    dataInicio?: string,
    dataFim?: string
  ): Observable<ResumoClinicoPaciente> {
    let params = new HttpParams().set('periodo', periodo);
    if (dataInicio) params = params.set('dataInicio', dataInicio);
    if (dataFim) params = params.set('dataFim', dataFim);
    return this.http.get<ResumoClinicoPaciente>(`${this.pacientesUrl}/${id}/resumo-clinico`, { params });
  }

  getAlertasPaciente(id: string): Observable<AlertaPaciente[]> {
    return this.http.get<AlertaPaciente[]>(`${this.pacientesUrl}/${id}/alertas`);
  }

  getRefeicoesPaciente(id: string): Observable<RefeicaoPaciente[]> {
    return this.http.get<RefeicaoPaciente[]>(`${this.pacientesUrl}/${id}/refeicoes`);
  }

  getHistoricoAlimentar(id: string, data: string): Observable<HistoricoAlimentarDia> {
    return this.http.get<HistoricoAlimentarDia>(`${this.pacientesUrl}/${id}/historico-alimentar`, {
      params: new HttpParams().set('data', data)
    });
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

  getHistoricoAlimentarClinico(id: string, inicio: string, fim: string): Observable<HistoricoAlimentarClinico> {
    const params = new HttpParams().set('inicio', inicio).set('fim', fim);
    return this.http.get<HistoricoAlimentarClinico>(
      `${this.pacientesUrl}/${id}/historico-alimentar-clinico`,
      { params }
    );
  }

  getPlanosRefeicoes(filtros?: PlanoRefeicoesFiltros): Observable<PlanoRefeicoesResumo[]> {
    let params = new HttpParams();
    if (filtros?.pacienteId) params = params.set('pacienteId', filtros.pacienteId);
    if (filtros?.estado) params = params.set('estado', filtros.estado);
    return this.http.get<PlanoRefeicoesResumo[]>(this.planosUrl, { params });
  }

  getPlanosDoPaciente(pacienteId: string): Observable<PlanoRefeicoesResumo[]> {
    return this.http.get<PlanoRefeicoesResumo[]>(`${this.pacientesUrl}/${pacienteId}/planos`);
  }

  getPlanoRefeicoesById(id: string): Observable<PlanoRefeicoesDetalhe> {
    return this.http.get<Partial<PlanoRefeicoesDetalhe>>(`${this.planosUrl}/${id}`).pipe(
      map((plano) => this.normalizarPlanoDetalhe(plano))
    );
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

  eliminarPlanoRefeicoes(id: string): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.planosUrl}/${id}`);
  }

  suspenderPlanoRefeicoes(id: string): Observable<PlanoRefeicoesDetalhe> {
    return this.http.patch<Partial<PlanoRefeicoesDetalhe>>(`${this.planosUrl}/${id}/suspender`, {}).pipe(
      map((plano) => this.normalizarPlanoDetalhe(plano))
    );
  }

  reativarPlanoRefeicoes(id: string): Observable<PlanoRefeicoesDetalhe> {
    return this.http.patch<Partial<PlanoRefeicoesDetalhe>>(`${this.planosUrl}/${id}/reativar`, {}).pipe(
      map((plano) => this.normalizarPlanoDetalhe(plano))
    );
  }

  exportarPlanoPorIdXML(id: string): Observable<string> {
    return this.http.get(`${this.planosUrl}/${id}/export/xml`, { responseType: 'text' });
  }

  private normalizarPlanoDetalhe(plano: Partial<PlanoRefeicoesDetalhe>): PlanoRefeicoesDetalhe {
    const refeicoes = Array.isArray(plano.refeicoes) ? plano.refeicoes : [];
    const dias = Array.isArray(plano.dias) ? plano.dias : [];
    const refeicoesParaTotais = dias.length ? dias.flatMap((dia) => dia.refeicoes || []) : refeicoes;
    const totais = refeicoesParaTotais.reduce((soma, refeicao) => {
      (refeicao.itens || []).forEach((item) => {
        soma.proteina += Number(item.proteina) || 0;
        soma.hidratos += Number(item.hidratos) || 0;
        soma.acucares += Number(item.acucares) || 0;
        soma.fibra += Number(item.fibra) || 0;
        soma.gordura += Number(item.gordura) || 0;
        soma.calorias += Number(item.calorias) || 0;
      });
      return soma;
    }, { proteina: 0, hidratos: 0, acucares: 0, fibra: 0, gordura: 0, calorias: 0 });

    return {
      id: String(plano.id || ''),
      pacienteId: String(plano.pacienteId || ''),
      pacienteNome: plano.pacienteNome || 'Paciente',
      nomePlano: plano.nomePlano || '',
      dataInicio: plano.dataInicio || '',
      dataFim: plano.dataFim || '',
      estado: plano.estado || 'ativo',
      estadoLabel: plano.estadoLabel || 'Ativo',
      suspenso: Boolean(plano.suspenso || plano.estado === 'suspenso'),
      criadoPor: plano.criadoPor || 'Utilizador não disponível',
      totalCalorias: totais.calorias,
      observacoes: plano.observacoes || '',
      refeicoesPlaneadas: Array.isArray(plano.refeicoesPlaneadas) ? plano.refeicoesPlaneadas : [],
      refeicoes,
      dias,
      totais
    };
  }
}

import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { finalize } from 'rxjs';
import { MedicoService } from '../../../core/services/medico.service';
import { ResumoClinicoPaciente } from '../../../shared/models/resumo-clinico-paciente.model';
import {
  OBJETIVO_MODERADA_MAX_DIARIO,
  OBJETIVO_MODERADA_MAX_SEMANAL,
  OBJETIVO_MODERADA_MIN_DIARIO,
  OBJETIVO_MODERADA_MIN_SEMANAL
} from '../../../shared/utils/atividade-fisica-recomendacoes';

type PeriodoDashboard = '7' | '30' | 'mes' | 'personalizado';
@Component({
  selector: 'app-medico-paciente-detalhes',
  imports: [CommonModule, FormsModule],
  templateUrl: './medico-paciente-detalhes.component.html',
  styleUrl: './medico-paciente-detalhes.component.css'
})
export class MedicoPacienteDetalhesComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly medicoService = inject(MedicoService);
  private readonly changeDetector = inject(ChangeDetectorRef);

  pacienteId = '';
  dashboard: ResumoClinicoPaciente | null = null;
  periodo: PeriodoDashboard = '30';
  dataInicio = '';
  dataFim = '';
  loading = true;
  notFound = false;
  error = '';

  ngOnInit(): void {
    this.pacienteId = this.route.snapshot.paramMap.get('id') || '';
    if (!this.pacienteId) {
      this.loading = false;
      this.notFound = true;
      return;
    }
    this.carregar();
  }

  carregar(): void {
    if (this.periodo === 'personalizado' && (!this.dataInicio || !this.dataFim)) {
      this.error = 'Selecione as datas inicial e final para aplicar o período personalizado.';
      this.loading = false;
      return;
    }
    this.loading = true;
    this.error = '';
    this.notFound = false;
    const personalizado = this.periodo === 'personalizado';
    this.medicoService.getResumoClinico(
      this.pacienteId,
      personalizado ? '30' : this.periodo,
      personalizado ? this.dataInicio : undefined,
      personalizado ? this.dataFim : undefined
    ).pipe(finalize(() => {
      this.loading = false;
      this.changeDetector.markForCheck();
    })).subscribe({
      next: (dashboard) => this.dashboard = dashboard,
      error: (requestError: HttpErrorResponse) => {
        if (requestError.status === 404) this.notFound = true;
        else this.error = requestError.status === 400
          ? 'Selecione um intervalo de datas válido.'
          : 'Não foi possível carregar os dados do paciente. Tente novamente.';
      }
    });
  }

  aplicarPeriodoAutomaticamente(): void {
    this.error = '';
    if (this.periodo !== 'personalizado') this.carregar();
    else this.aplicarPeriodoPersonalizado();
  }

  aplicarPeriodoPersonalizado(): void {
    this.error = '';
    if (this.periodo === 'personalizado' && this.dataInicio && this.dataFim) this.carregar();
  }

  limparPeriodo(): void {
    this.periodo = '30';
    this.dataInicio = '';
    this.dataFim = '';
    this.carregar();
  }

  idade(dataNascimento?: string): string {
    if (!dataNascimento) return 'Não registado';
    const nascimento = new Date(dataNascimento);
    if (Number.isNaN(nascimento.getTime())) return 'Não registado';
    const hoje = new Date();
    let idade = hoje.getFullYear() - nascimento.getFullYear();
    if (hoje.getMonth() < nascimento.getMonth() || (hoje.getMonth() === nascimento.getMonth() && hoje.getDate() < nascimento.getDate())) idade--;
    return `${idade} anos`;
  }

  imc(): string {
    const paciente = this.dashboard?.paciente;
    if (!paciente?.peso || !paciente.altura) return 'Não registado';
    const altura = paciente.altura > 3 ? paciente.altura / 100 : paciente.altura;
    return (paciente.peso / (altura * altura)).toFixed(1);
  }

  imcInterpretacao(): string {
    const valor = Number(this.imc());
    if (!Number.isFinite(valor)) return 'Sem dados';
    if (valor < 18.5) return 'Abaixo do peso';
    if (valor < 25) return 'Peso normal';
    if (valor < 30) return 'Excesso de peso';
    return 'Obesidade';
  }

  valor(valor: unknown, sufixo = ''): string {
    return valor === undefined || valor === null || valor === '' ? 'Não registado' : `${valor}${sufixo}`;
  }

  get objetivoAtividadeDiario(): number {
    return OBJETIVO_MODERADA_MIN_DIARIO;
  }

  get objetivoAtividadePeriodo(): number {
    if (this.periodo === '7') return OBJETIVO_MODERADA_MIN_SEMANAL;
    return OBJETIVO_MODERADA_MIN_DIARIO * (this.dashboard?.periodo.dias || 1);
  }

  get objetivoAtividadeMaximoPeriodo(): number {
    if (this.periodo === '7') return OBJETIVO_MODERADA_MAX_SEMANAL;
    return OBJETIVO_MODERADA_MAX_DIARIO * (this.dashboard?.periodo.dias || 1);
  }

  get alturaObjetivoAtividade(): number {
    if (this.maximoGraficoAtividade <= 0) return 0;
    return Math.min(100, (this.objetivoAtividadeDiario / this.maximoGraficoAtividade) * 100);
  }

  alturaAtividade(valor: number): number {
    if (valor <= 0 || this.maximoGraficoAtividade <= 0) return 0;
    return Math.min(100, (valor / this.maximoGraficoAtividade) * 100);
  }

  percentagemAtividade(): number {
    return Math.min(
      100,
      ((this.dashboard?.indicadores.minutosAtividadeEquivalentes || 0) / this.objetivoAtividadePeriodo) * 100
    );
  }

  dataCurta(data: string): string {
    return new Date(`${data}T12:00:00`).toLocaleDateString('pt-PT', { day: '2-digit', month: 'short' });
  }

  private get maximoGraficoAtividade(): number {
    return Math.max(
      this.objetivoAtividadeDiario,
      ...(this.dashboard?.graficos.atividadePorDia || []).map((item) => item.valor),
      1
    );
  }

}

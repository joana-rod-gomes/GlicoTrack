import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { MedicoService } from '../../../core/services/medico.service';
import {
  DadosGrafico,
  ResumoClinicoPaciente
} from '../../../shared/models/resumo-clinico-paciente.model';

type PeriodoDashboard = '7' | '30' | 'mes' | 'personalizado';
type SecaoPaciente = 'alimentar' | 'insulina' | 'atividade';

@Component({
  selector: 'app-medico-paciente-detalhes',
  imports: [CommonModule, FormsModule],
  templateUrl: './medico-paciente-detalhes.component.html',
  styleUrl: './medico-paciente-detalhes.component.css'
})
export class MedicoPacienteDetalhesComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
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

  limparPeriodo(): void {
    this.periodo = '30';
    this.dataInicio = '';
    this.dataFim = '';
    this.carregar();
  }

  navegarPara(secao: SecaoPaciente): void {
    if (!this.pacienteId) return;

    const destinos: Record<SecaoPaciente, string> = {
      alimentar: 'historico-alimentar',
      insulina: 'insulina',
      atividade: 'atividade-fisica'
    };

    void this.router.navigate(['/medico/pacientes', this.pacienteId, destinos[secao]]);
  }

  navegarComTeclado(event: KeyboardEvent, secao: SecaoPaciente): void {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    this.navegarPara(secao);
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

  alturaGrafico(serie: DadosGrafico[], valor: number): number {
    const maximo = Math.max(...serie.map((item) => item.valor), 1);
    return Math.max(4, (valor / maximo) * 100);
  }

  percentagemAtividade(): number {
    return Math.min(100, ((this.dashboard?.indicadores.minutosAtividade || 0) / 150) * 100);
  }

  dataCurta(data: string): string {
    return new Date(`${data}T12:00:00`).toLocaleDateString('pt-PT', { day: '2-digit', month: 'short' });
  }

}

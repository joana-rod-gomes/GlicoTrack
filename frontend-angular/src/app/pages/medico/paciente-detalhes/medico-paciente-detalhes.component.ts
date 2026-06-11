import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Observable, finalize, forkJoin, catchError, map, of, switchMap } from 'rxjs';
import { MedicoService } from '../../../core/services/medico.service';
import {
  AlertaPaciente, AtividadePaciente, GravidadeAlerta, InsulinaPaciente,
  MedicoPacienteDetalhes, RefeicaoPaciente, ResumoPaciente
} from '../../../shared/models/medico-paciente-detalhes.model';
import { PlanoRefeicoesResumo } from '../../../shared/models/medico-planos-refeicoes.model';

type HistoricoTab = 'refeicoes' | 'insulina' | 'atividades';
type Periodo = '7' | '30' | 'todos';

@Component({
  selector: 'app-medico-paciente-detalhes',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './medico-paciente-detalhes.component.html',
  styleUrl: './medico-paciente-detalhes.component.css'
})
export class MedicoPacienteDetalhesComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly medicoService = inject(MedicoService);
  private readonly changeDetector = inject(ChangeDetectorRef);

  paciente: MedicoPacienteDetalhes | null = null;
  resumo: ResumoPaciente = { refeicoesRegistadas: 0, administracoesInsulina: 0, atividadesFisicas: 0, alertasAtivos: 0 };
  alertas: AlertaPaciente[] = [];
  refeicoes: RefeicaoPaciente[] = [];
  insulina: InsulinaPaciente[] = [];
  atividades: AtividadePaciente[] = [];
  planos: PlanoRefeicoesResumo[] = [];
  activeTab: HistoricoTab = 'refeicoes';
  periodo: Periodo = '30';
  loading = true;
  notFound = false;
  error = '';
  message = '';
  updatingAlertId = '';

  ngOnInit(): void {
    const pacienteId = this.route.snapshot.paramMap.get('id');
    console.log('[DEBUG DETALHE] route param id:', pacienteId);
    if (!pacienteId || pacienteId === 'undefined' || pacienteId === 'null') {
      this.loading = false;
      this.notFound = true;
      return;
    }
    this.load(pacienteId);
  }

  load(pacienteId: string): void {
    this.loading = true;
    this.error = '';
    this.notFound = false;

    const defaultResumo: ResumoPaciente = {
      refeicoesRegistadas: 0,
      administracoesInsulina: 0,
      atividadesFisicas: 0,
      alertasAtivos: 0
    };
    let partialLoadFailed = false;

    const safe = <T>(observable: Observable<T>, fallback: T): Observable<T> => observable.pipe(
      catchError(() => {
        partialLoadFailed = true;
        return of(fallback);
      })
    );

    this.medicoService.getPacienteById(pacienteId).pipe(
      switchMap((paciente) => {
        console.log('[DEBUG DETALHE] resposta paciente:', paciente);
        return forkJoin({
          resumo: safe(this.medicoService.getResumoPaciente(pacienteId), defaultResumo),
          alertas: safe(this.medicoService.getAlertasPaciente(pacienteId), []),
          refeicoes: safe(this.medicoService.getRefeicoesPaciente(pacienteId), []),
          insulina: safe(this.medicoService.getInsulinaPaciente(pacienteId), []),
          atividades: safe(this.medicoService.getAtividadesPaciente(pacienteId), []),
          planos: safe(this.medicoService.getPlanosDoPaciente(pacienteId), [])
        }).pipe(map((data) => ({ paciente, ...data })));
      })
    ).pipe(finalize(() => {
        this.loading = false;
        this.changeDetector.markForCheck();
      }))
      .subscribe({
        next: (data) => {
          this.paciente = data.paciente;
          this.resumo = data.resumo;
          this.alertas = data.alertas;
          this.refeicoes = data.refeicoes;
          this.insulina = data.insulina;
          this.atividades = data.atividades;
          this.planos = data.planos;

          if (partialLoadFailed) {
            this.error = 'Os dados principais do paciente foram carregados, mas algumas informações adicionais não estão disponíveis.';
          }
        },
        error: (requestError: HttpErrorResponse) => {
        console.error('[DEBUG DETALHE] erro ao carregar paciente:', requestError);
        if (requestError.status === 404) {
          this.notFound = true;
        } else {
          this.error = 'Não foi possível carregar os detalhes do paciente. Tente novamente.';
        }
      }
    });
  }

  get refeicoesFiltradas(): RefeicaoPaciente[] { return this.filtrarPeriodo(this.refeicoes); }
  get insulinaFiltrada(): InsulinaPaciente[] { return this.filtrarPeriodo(this.insulina); }
  get atividadesFiltradas(): AtividadePaciente[] { return this.filtrarPeriodo(this.atividades); }
  get planoAtivo(): PlanoRefeicoesResumo | undefined { return this.planos.find((plano) => plano.estado === 'ativo'); }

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
    if (!this.paciente?.peso || !this.paciente.altura) return 'Não registado';
    const alturaMetros = this.paciente.altura > 3 ? this.paciente.altura / 100 : this.paciente.altura;
    return (this.paciente.peso / (alturaMetros * alturaMetros)).toFixed(1);
  }

  valor(valor: unknown, sufixo = ''): string {
    return valor === undefined || valor === null || valor === '' ? 'Não registado' : `${valor}${sufixo}`;
  }

  gravidadeClass(gravidade: GravidadeAlerta): string {
    if (gravidade === 'Crítico') return 'severity-critical';
    if (gravidade === 'Moderado') return 'severity-moderate';
    return 'severity-low';
  }

  avaliacaoClass(avaliacao: RefeicaoPaciente['avaliacao']): string {
    if (avaliacao === 'Não adequada') return 'fail';
    if (avaliacao === 'Adequada') return 'ok';
    return 'type';
  }

  marcarComoVisto(alerta: AlertaPaciente): void {
    this.updatingAlertId = alerta.id;
    this.medicoService.marcarAlertaComoVisto(alerta.id).pipe(finalize(() => {
      this.updatingAlertId = '';
      this.changeDetector.markForCheck();
    })).subscribe({
      next: () => {
        this.alertas = this.alertas.filter((item) => item.id !== alerta.id);
        this.resumo.alertasAtivos = Math.max(0, this.resumo.alertasAtivos - 1);
        if (this.paciente) {
          this.paciente.alertasAtivos = this.resumo.alertasAtivos;
          this.paciente.estado = this.resumo.alertasAtivos ? 'Com alertas ativos' : 'Sem alertas ativos';
        }
      },
      error: () => this.error = 'Não foi possível marcar o alerta como visto.'
    });
  }

  exportarDadosXML(): void {
    if (!this.paciente) return;
    this.medicoService.exportarPacienteXML(this.pacienteId).subscribe({
      next: (xml) => {
        const url = URL.createObjectURL(new Blob([xml], { type: 'application/xml' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = `paciente-${this.paciente?.id}.xml`;
        link.click();
        URL.revokeObjectURL(url);
        this.message = 'Exportação XML preparada com sucesso.';
        this.changeDetector.markForCheck();
      },
      error: () => {
        this.message = 'Não foi possível exportar os dados em XML.';
        this.changeDetector.markForCheck();
      }
    });
  }

  private filtrarPeriodo<T extends { dataHora: string }>(itens: T[]): T[] {
    if (this.periodo === 'todos') return itens;
    const limite = new Date();
    limite.setDate(limite.getDate() - Number(this.periodo));
    return itens.filter((item) => new Date(item.dataHora) >= limite);
  }

  get pacienteId(): string {
    return this.paciente?.id || (this.paciente as any)?._id || '';
  }
}

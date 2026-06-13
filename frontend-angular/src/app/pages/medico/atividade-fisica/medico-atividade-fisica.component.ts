import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { AtividadeFisicaService } from '../../../core/services/atividade-fisica.service';
import { MedicoService } from '../../../core/services/medico.service';
import {
  AtividadeFisicaFiltros,
  AtividadeFisicaPaciente,
  IntensidadeAtividade,
  ResumoAtividadeFisica
} from '../../../shared/models/atividade-fisica.model';
import { calcularResumoAtividadeFisica } from './calcular-resumo-atividade-fisica';

@Component({
  selector: 'app-medico-atividade-fisica',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './medico-atividade-fisica.component.html',
  styleUrl: './medico-atividade-fisica.component.css'
})
export class MedicoAtividadeFisicaComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly atividadeService = inject(AtividadeFisicaService);
  private readonly medicoService = inject(MedicoService);
  private readonly changeDetector = inject(ChangeDetectorRef);

  pacienteId = '';
  pacienteNome = 'Paciente';
  atividades: AtividadeFisicaPaciente[] = [];
  tiposDisponiveis: string[] = [];
  filtros: AtividadeFisicaFiltros = {};
  resumo: ResumoAtividadeFisica = calcularResumoAtividadeFisica([]);
  loading = true;
  error = '';

  ngOnInit(): void {
    this.pacienteId = this.route.snapshot.paramMap.get('id') || '';
    this.carregarInicial();
  }

  carregarInicial(): void {
    if (!this.pacienteId) {
      this.error = 'Paciente inválido.';
      this.loading = false;
      return;
    }
    this.loading = true;
    forkJoin({
      paciente: this.medicoService.getPacienteById(this.pacienteId),
      atividades: this.atividadeService.getAtividadesPorPaciente(this.pacienteId)
    }).pipe(finalize(() => {
      this.loading = false;
      this.changeDetector.markForCheck();
    })).subscribe({
      next: ({ paciente, atividades }) => {
        this.pacienteNome = paciente.nome;
        this.tiposDisponiveis = [...new Set(atividades.map((item) => item.tipoAtividade).filter(Boolean))].sort();
        this.atualizarAtividades(atividades);
      },
      error: () => this.error = 'Não foi possível carregar o histórico de atividade física.'
    });
  }

  aplicarFiltros(): void {
    this.loading = true;
    this.error = '';
    this.atividadeService.getAtividadesPorPaciente(this.pacienteId, this.filtros).pipe(finalize(() => {
      this.loading = false;
      this.changeDetector.markForCheck();
    })).subscribe({
      next: (atividades) => this.atualizarAtividades(atividades),
      error: () => this.error = 'Não foi possível aplicar os filtros de atividade física.'
    });
  }

  limparFiltros(): void {
    this.filtros = {};
    this.aplicarFiltros();
  }

  intensidadeLabel(intensidade: string): string {
    return intensidade ? intensidade.charAt(0).toUpperCase() + intensidade.slice(1) : 'Não registada';
  }

  intensidadeClass(intensidade: IntensidadeAtividade): string {
    return `intensity-${intensidade}`;
  }

  iconeAtividade(tipo: string): string {
    const valor = tipo.toLowerCase();
    if (valor.includes('caminh')) return 'bi-person-walking';
    if (valor.includes('corr')) return 'bi-speedometer';
    if (valor.includes('bicicl') || valor.includes('cicl')) return 'bi-bicycle';
    if (valor.includes('gin') || valor.includes('força') || valor.includes('forca')) return 'bi-heart-pulse';
    if (valor.includes('nata')) return 'bi-water';
    return 'bi-lightning-charge';
  }

  dataLabel(data: string): string {
    return new Date(`${data}T12:00:00`).toLocaleDateString('pt-PT', { day: '2-digit', month: 'short' });
  }

  trackById(_: number, item: AtividadeFisicaPaciente): string {
    return item._id;
  }

  private atualizarAtividades(atividades: AtividadeFisicaPaciente[]): void {
    this.atividades = atividades;
    this.resumo = calcularResumoAtividadeFisica(atividades);
  }
}

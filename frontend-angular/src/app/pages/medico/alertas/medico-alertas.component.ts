import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { MedicoService } from '../../../core/services/medico.service';
import { AlertaClinico, AlertaFiltros } from '../../../shared/models/alerta-clinico.model';
import { MedicoPaciente } from '../../../shared/models/medico-paciente.model';
import { PacienteAutocompleteComponent } from '../../../shared/components/paciente-autocomplete/paciente-autocomplete.component';

@Component({
  selector: 'app-medico-alertas',
  imports: [CommonModule, FormsModule, RouterLink, PacienteAutocompleteComponent],
  templateUrl: './medico-alertas.component.html',
  styleUrl: './medico-alertas.component.css'
})
export class MedicoAlertasComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly medicoService = inject(MedicoService);
  private readonly changeDetector = inject(ChangeDetectorRef);

  pacientes: MedicoPaciente[] = [];
  alertas: AlertaClinico[] = [];
  filtros: AlertaFiltros = {};
  loading = true;
  error = '';
  updatingId = '';
  pacienteId = '';

  readonly tiposAlerta = [
    'Excesso de açúcar',
    'Excesso de hidratos de carbono',
    'Limite diário de calorias ultrapassado',
    'Limite diário de hidratos ultrapassado',
    'Limite diário de proteína ultrapassado',
    'Limite diário de gordura ultrapassado',
    'Refeição inadequada',
    'Falta de registo de insulina',
    'Atividade física insuficiente'
  ];
  readonly gravidades = ['Baixa', 'Média', 'Alta', 'Crítica'];
  readonly estados = ['Pendente', 'Visto'];

  get totalAlertas(): number {
    return this.alertas.length;
  }

  get alertasPendentes(): number {
    return this.alertas.filter((alerta) => alerta.estado === 'Pendente').length;
  }

  get alertasCriticos(): number {
    return this.alertas.filter((alerta) => alerta.gravidade === 'Alta' || alerta.gravidade === 'Crítica').length;
  }

  get pacientesComAlertas(): number {
    return new Set(this.alertas.map((alerta) => alerta.pacienteId)).size;
  }

  ngOnInit(): void {
    this.pacienteId = this.route.snapshot.paramMap.get('id') || '';
    this.filtros.pacienteId = this.pacienteId || this.route.snapshot.queryParamMap.get('pacienteId') || undefined;
    this.loadInitialData();
  }

  loadInitialData(): void {
    this.loading = true;
    this.error = '';

    forkJoin({
      pacientes: this.medicoService.getPacientesDoMedico(),
      alertas: this.medicoService.getAlertasClinicos(this.filtros)
    }).pipe(
      finalize(() => {
        this.loading = false;
        this.changeDetector.markForCheck();
      })
    ).subscribe({
      next: ({ pacientes, alertas }) => {
        this.pacientes = pacientes;
        this.alertas = alertas;
      },
      error: () => {
        this.error = 'Não foi possível carregar os alertas clínicos. Tente novamente.';
      }
    });
  }

  aplicarFiltros(): void {
    this.loading = true;
    this.error = '';

    this.medicoService.getAlertasClinicos(this.filtros).pipe(
      finalize(() => {
        this.loading = false;
        this.changeDetector.markForCheck();
      })
    ).subscribe({
      next: (alertas) => this.alertas = alertas,
      error: () => this.error = 'Não foi possível carregar os alertas clínicos. Tente novamente.'
    });
  }

  selecionarPacienteFiltro(pacienteId: string): void {
    this.filtros.pacienteId = pacienteId || undefined;
    this.aplicarFiltros();
  }

  limparFiltros(): void {
    this.filtros = { pacienteId: this.pacienteId || undefined };
    this.aplicarFiltros();
  }

  get pacienteSelecionado(): MedicoPaciente | undefined {
    return this.pacientes.find((paciente) => paciente.id === this.pacienteId);
  }

  marcarComoVisto(alerta: AlertaClinico): void {
    this.updatingId = alerta.id;

    this.medicoService.marcarAlertaComoVisto(alerta.id).pipe(
      finalize(() => {
        this.updatingId = '';
        this.changeDetector.markForCheck();
      })
    ).subscribe({
      next: (atualizado) => {
        const index = this.alertas.findIndex((item) => item.id === atualizado.id);
        if (index >= 0) this.alertas[index] = atualizado;
      },
      error: () => this.error = 'Não foi possível marcar o alerta como visto.'
    });
  }

  gravidadeClass(gravidade: string): string {
    if (gravidade === 'Crítica') return 'severity-critical';
    if (gravidade === 'Alta') return 'severity-high';
    if (gravidade === 'Média') return 'severity-medium';
    return 'severity-low';
  }
}

import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { MedicoService } from '../../../core/services/medico.service';
import { MedicoPaciente } from '../../../shared/models/medico-paciente.model';
import { PlanoRefeicoesResumo } from '../../../shared/models/medico-planos-refeicoes.model';
import { classeEstadoPlano } from '../../../shared/utils/plano-estado.util';

@Component({
  selector: 'app-medico-planos-refeicoes',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './medico-planos-refeicoes.component.html',
  styleUrl: './medico-planos-refeicoes.component.css'
})
export class MedicoPlanosRefeicoesComponent implements OnInit {
  private readonly service = inject(MedicoService);
  private readonly route = inject(ActivatedRoute);
  private readonly changeDetector = inject(ChangeDetectorRef);

  pacienteId = '';
  pacientes: MedicoPaciente[] = [];
  planos: PlanoRefeicoesResumo[] = [];
  estado = '';
  loading = true;
  error = '';

  ngOnInit(): void {
    this.pacienteId = this.route.snapshot.paramMap.get('id') || '';
    this.carregar();
  }

  carregar(): void {
    this.loading = true;
    this.error = '';
    forkJoin({
      pacientes: this.service.getPacientesDoMedico(),
      planos: this.pacienteId
        ? this.service.getPlanosDoPaciente(this.pacienteId)
        : this.service.getPlanosRefeicoes({
          pacienteId: undefined,
          estado: this.estado || undefined
        })
    }).pipe(finalize(() => {
      this.loading = false;
      this.changeDetector.markForCheck();
    })).subscribe({
      next: ({ pacientes, planos }) => {
        this.pacientes = pacientes;
        this.planos = this.estado ? planos.filter((plano) => plano.estado === this.estado) : planos;
      },
      error: () => this.error = 'Não foi possível carregar os planos de refeições.'
    });
  }

  get pacienteNome(): string {
    return this.pacientes.find((paciente) => paciente.id === this.pacienteId)?.nome || '';
  }

  get pacienteContexto(): MedicoPaciente | undefined {
    return this.pacientes.find((paciente) => paciente.id === this.pacienteId);
  }

  get ativos(): number {
    return this.planos.filter((plano) => plano.estado === 'ativo').length;
  }

  get finalizados(): number {
    return this.planos.filter((plano) => plano.estado === 'finalizado').length;
  }

  classeEstado(estado: string): string {
    return classeEstadoPlano(estado);
  }

  getMediaCaloriasPlano(plano: PlanoRefeicoesResumo): number | null {
    const media = Number(plano.mediaCaloriasDiaria);
    if (Number.isFinite(media) && media > 0) return Math.round(media);
    const legado = Number(plano.totalCalorias);
    return Number.isFinite(legado) && legado > 0 ? Math.round(legado) : null;
  }

}

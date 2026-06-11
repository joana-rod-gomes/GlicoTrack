import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { MedicoService } from '../../../core/services/medico.service';
import { MedicoPacienteDetalhes } from '../../../shared/models/medico-paciente-detalhes.model';
import { CriarRecomendacaoClinicaPayload } from '../../../shared/models/recomendacao-clinica.model';

@Component({
  selector: 'app-recomendacao-clinica-form',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './recomendacao-clinica-form.component.html',
  styleUrl: './recomendacao-clinica-form.component.css'
})
export class RecomendacaoClinicaFormComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly service = inject(MedicoService);
  private readonly changeDetector = inject(ChangeDetectorRef);

  pacienteId = '';
  paciente: MedicoPacienteDetalhes | null = null;
  modelo: CriarRecomendacaoClinicaPayload = {
    objetivo: '',
    recomendacoesGerais: '',
    observacoesClinicas: '',
    ativo: true
  };
  loading = true;
  saving = false;
  error = '';

  ngOnInit(): void {
    this.pacienteId = this.route.snapshot.paramMap.get('id') || '';
    if (!this.pacienteId) {
      this.loading = false;
      this.error = 'Paciente não identificado.';
      return;
    }
    this.service.getPacienteById(this.pacienteId).pipe(
      finalize(() => {
        this.loading = false;
        this.changeDetector.markForCheck();
      })
    ).subscribe({
      next: (paciente) => this.paciente = paciente,
      error: () => this.error = 'Não foi possível carregar o paciente.'
    });
  }

  guardar(): void {
    if (!this.modelo.objetivo.trim() || !this.modelo.recomendacoesGerais.trim()) {
      this.error = 'Preencha o objetivo e as recomendações gerais.';
      return;
    }
    this.saving = true;
    this.error = '';
    this.service.criarRecomendacaoPaciente(this.pacienteId, this.modelo).pipe(
      finalize(() => {
        this.saving = false;
        this.changeDetector.markForCheck();
      })
    ).subscribe({
      next: () => this.router.navigate(['/medico/pacientes', this.pacienteId]),
      error: () => this.error = 'Não foi possível guardar a recomendação clínica.'
    });
  }
}

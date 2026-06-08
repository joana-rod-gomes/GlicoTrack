import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { MedicoService } from '../../../core/services/medico.service';
import { MedicoPaciente } from '../../../shared/models/medico-paciente.model';
import { GuardarPlanoRefeicoesPayload } from '../../../shared/models/medico-planos-refeicoes.model';

@Component({ selector: 'app-plano-refeicoes-form', imports: [CommonModule, FormsModule, RouterLink], templateUrl: './plano-refeicoes-form.component.html', styleUrl: './plano-refeicoes-form.component.css' })
export class PlanoRefeicoesFormComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly service = inject(MedicoService);
  private readonly changeDetector = inject(ChangeDetectorRef);
  planoId = ''; pacienteId = ''; pacientes: MedicoPaciente[] = [];
  modelo: GuardarPlanoRefeicoesPayload = { nomePlano: '', dataInicio: '', dataFim: '', estado: 'rascunho', avaliacaoGlobal: '', observacoes: '' };
  loading = true; saving = false; error = '';

  ngOnInit(): void {
    this.planoId = this.route.snapshot.paramMap.get('planoId') || '';
    this.pacienteId = this.route.snapshot.paramMap.get('id') || '';
    this.service.getPacientesDoMedico().subscribe({
      next: (pacientes) => { this.pacientes = pacientes; if (this.pacienteId) this.modelo.pacienteId = this.pacienteId; if (this.planoId) this.carregarPlano(); else this.loading = false; this.changeDetector.markForCheck(); },
      error: () => { this.loading = false; this.error = 'Não foi possível carregar os pacientes.'; }
    });
  }

  carregarPlano(): void {
    this.service.getPlanoRefeicoesById(this.planoId).pipe(finalize(() => { this.loading = false; this.changeDetector.markForCheck(); })).subscribe({
      next: (plano) => this.modelo = { pacienteId: plano.pacienteId, nomePlano: plano.nomePlano, dataInicio: plano.dataInicio.slice(0, 10), dataFim: plano.dataFim.slice(0, 10), estado: plano.estado, avaliacaoGlobal: plano.avaliacaoGlobal, observacoes: plano.observacoes },
      error: () => this.error = 'Não foi possível carregar o plano.'
    });
  }

  guardar(): void {
    if (!this.modelo.pacienteId || !this.modelo.nomePlano || !this.modelo.dataInicio || !this.modelo.dataFim) { this.error = 'Preencha o paciente, nome e período do plano.'; return; }
    this.saving = true; this.error = '';
    const request = this.planoId ? this.service.editarPlanoRefeicoes(this.planoId, this.modelo) : this.pacienteId ? this.service.criarPlanoDoPaciente(this.pacienteId, this.modelo) : this.service.criarPlanoRefeicoes(this.modelo);
    request.pipe(finalize(() => { this.saving = false; this.changeDetector.markForCheck(); })).subscribe({ next: (plano) => this.router.navigate(['/medico/planos-refeicoes', plano.id]), error: () => this.error = 'Não foi possível guardar o plano de refeições.' });
  }
}

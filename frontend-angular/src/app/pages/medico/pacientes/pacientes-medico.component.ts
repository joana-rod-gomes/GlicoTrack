import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { MedicoService } from '../../../core/services/medico.service';
import { MedicoPaciente } from '../../../shared/models/medico-paciente.model';

@Component({
  selector: 'app-pacientes-medico',
  imports: [CommonModule, RouterLink],
  template: `
    <section class="page-header">
      <span>Acompanhamento clínico</span>
      <h1>Os meus pacientes</h1>
      <p>Consulte os pacientes associados ao seu acompanhamento clínico.</p>
    </section>

    <section class="metrics">
      <article class="metric"><span>Total de pacientes</span><strong>{{ loading ? '...' : pacientes.length }}</strong></article>
      <article class="metric"><span>Pacientes com alertas ativos</span><strong>{{ loading ? '...' : pacientesComAlertas }}</strong></article>
      <article class="metric"><span>Último registo recebido</span><strong>{{ loading ? '...' : (ultimoRegisto | date:'dd/MM/yyyy') || 'Não disponível' }}</strong></article>
    </section>

    <section class="panel">
      <div class="section-title">
        <div><span class="eyebrow">Lista de acompanhamento</span><h2>Pacientes associados</h2></div>
        <button *ngIf="error" type="button" class="secondary" (click)="load()">Tentar novamente</button>
      </div>

      <div *ngIf="loading" class="message">A carregar pacientes...</div>
      <div *ngIf="error && !loading" class="message error">{{ error }}</div>
      <div *ngIf="!loading && !error && pacientes.length === 0" class="message">Ainda não existem pacientes associados a este médico.</div>

      <div *ngIf="!loading && !error && pacientes.length > 0" class="table-wrap">
        <table>
          <thead><tr><th>Nome</th><th>Email</th><th>Tipo de diabetes</th><th>Idade / nascimento</th><th>Estado / alertas</th><th>Ações</th></tr></thead>
          <tbody>
            <tr *ngFor="let paciente of pacientes">
              <td><strong>{{ paciente.nome }}</strong></td>
              <td>{{ paciente.email }}</td>
              <td><span class="badge type">{{ paciente.tipoDiabetes }}</span></td>
              <td>{{ idade(paciente.dataNascimento) }}<span class="muted"> · {{ paciente.dataNascimento | date:'dd/MM/yyyy' }}</span></td>
              <td>
                <a *ngIf="paciente.alertasAtivos > 0" class="badge fail badge-link" routerLink="/medico/alertas" [queryParams]="{ pacienteId: paciente.id }">
                  {{ paciente.alertasAtivos }} alerta(s) ativo(s)
                </a>
                <span *ngIf="paciente.alertasAtivos === 0" class="badge ok">
                  {{ paciente.alertasAtivos === 0 ? 'Sem alertas ativos' : paciente.alertasAtivos + ' alerta(s) ativo(s)' }}
                </span>
              </td>
              <td><button type="button" class="secondary" [routerLink]="['/medico/pacientes', paciente.id]">Ver detalhes</button></td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  `
})
export class PacientesMedicoComponent implements OnInit {
  private readonly medicoService = inject(MedicoService);
  private readonly changeDetector = inject(ChangeDetectorRef);
  pacientes: MedicoPaciente[] = [];
  loading = true;
  error = '';

  get pacientesComAlertas(): number {
    return this.pacientes.filter((paciente) => paciente.alertasAtivos > 0).length;
  }

  get ultimoRegisto(): string | null {
    return this.pacientes
      .map((paciente) => paciente.ultimoRegisto)
      .filter((data): data is string => Boolean(data))
      .sort()
      .at(-1) || null;
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.error = '';
    this.medicoService.getPacientesDoMedico().pipe(
      finalize(() => {
        this.loading = false;
        this.changeDetector.markForCheck();
      })
    ).subscribe({
      next: (pacientes) => {
        this.pacientes = pacientes;
      },
      error: () => {
        this.error = 'Não foi possível carregar os pacientes. Tente novamente.';
      }
    });
  }

  idade(dataNascimento?: string): string {
    if (!dataNascimento) return 'Não disponível';

    const nascimento = new Date(dataNascimento);
    const hoje = new Date();
    let idade = hoje.getFullYear() - nascimento.getFullYear();
    const aindaNaoFezAnos = hoje.getMonth() < nascimento.getMonth()
      || (hoje.getMonth() === nascimento.getMonth() && hoje.getDate() < nascimento.getDate());

    if (aindaNaoFezAnos) idade--;
    return `${idade} anos`;
  }
}

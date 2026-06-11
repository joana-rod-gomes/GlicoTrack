import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { MedicoService } from '../../../core/services/medico.service';
import { MedicoPaciente } from '../../../shared/models/medico-paciente.model';

@Component({
  selector: 'app-pacientes-medico',
  imports: [CommonModule, FormsModule, RouterLink],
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

      <div *ngIf="!loading && !error && pacientes.length > 0" class="patient-filters">
        <label class="search-field">
          <span>Pesquisar</span>
          <input
            type="search"
            name="pesquisa"
            [(ngModel)]="pesquisa"
            (ngModelChange)="aplicarFiltros()"
            placeholder="Pesquisar paciente por nome ou email..."
          >
        </label>
        <label>
          <span>Tipo de diabetes</span>
          <select name="tipoDiabetes" [(ngModel)]="filtroTipoDiabetes" (ngModelChange)="aplicarFiltros()">
            <option value="todos">Todos</option>
            <option value="tipo-1">Tipo 1</option>
            <option value="tipo-2">Tipo 2</option>
            <option value="nao-registado">Não registado</option>
          </select>
        </label>
        <label>
          <span>Estado / alertas</span>
          <select name="alertas" [(ngModel)]="filtroAlertas" (ngModelChange)="aplicarFiltros()">
            <option value="todos">Todos</option>
            <option value="com-alertas">Com alertas ativos</option>
            <option value="sem-alertas">Sem alertas ativos</option>
          </select>
        </label>
        <label>
          <span>Data de nascimento</span>
          <select name="nascimento" [(ngModel)]="filtroNascimento" (ngModelChange)="aplicarFiltros()">
            <option value="todos">Todos</option>
            <option value="com-data">Com data registada</option>
            <option value="sem-data">Sem data registada</option>
          </select>
        </label>
        <button type="button" class="secondary clear-filters" (click)="limparFiltros()" [disabled]="!temFiltrosAtivos">
          Limpar filtros
        </button>
      </div>

      <div *ngIf="!loading && !error && pacientes.length > 0 && pacientesFiltrados.length === 0" class="message">
        Não foram encontrados pacientes com os critérios selecionados.
      </div>

      <div *ngIf="!loading && !error && pacientesFiltrados.length > 0" class="table-wrap">
        <table>
          <thead><tr><th>Nome</th><th>Email</th><th>Tipo de diabetes</th><th>Idade / nascimento</th><th>Estado / alertas</th><th>Ações</th></tr></thead>
          <tbody>
            <tr *ngFor="let paciente of pacientesFiltrados">
              <td><strong>{{ paciente.nome || 'Nome não disponível' }}</strong></td>
              <td>{{ paciente.email || 'Email não disponível' }}</td>
              <td><span class="badge type">{{ paciente.tipoDiabetes || 'Não registado' }}</span></td>
              <td>{{ idade(paciente.dataNascimento) }}<span *ngIf="paciente.dataNascimento" class="muted"> · {{ paciente.dataNascimento | date:'dd/MM/yyyy' }}</span></td>
              <td>
                <a *ngIf="numeroAlertas(paciente) > 0" class="badge fail badge-link" routerLink="/medico/alertas" [queryParams]="{ pacienteId: paciente.id }">
                  {{ numeroAlertas(paciente) }} alerta(s) ativo(s)
                </a>
                <span *ngIf="numeroAlertas(paciente) === 0" class="badge ok">Sem alertas ativos</span>
              </td>
              <td><button type="button" class="secondary" [routerLink]="['/medico/pacientes', paciente.id]">Ver detalhes</button></td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  `,
  styles: [`
    .patient-filters {
      align-items: end;
      background: #f8fbf9;
      border: 1px solid var(--border);
      border-radius: 8px;
      display: grid;
      gap: 12px;
      grid-template-columns: minmax(250px, 2fr) repeat(3, minmax(150px, 1fr)) auto;
      margin-bottom: 18px;
      padding: 16px;
    }

    .patient-filters label {
      color: var(--muted);
      display: grid;
      font-size: 0.78rem;
      font-weight: 800;
      gap: 7px;
      text-transform: uppercase;
    }

    .clear-filters {
      white-space: nowrap;
    }

    @media (max-width: 1180px) {
      .patient-filters {
        grid-template-columns: repeat(2, minmax(180px, 1fr));
      }

      .search-field {
        grid-column: 1 / -1;
      }
    }

    @media (max-width: 640px) {
      .patient-filters {
        grid-template-columns: 1fr;
      }

      .search-field {
        grid-column: auto;
      }

      .clear-filters {
        width: 100%;
      }
    }
  `]
})
export class PacientesMedicoComponent implements OnInit {
  private readonly medicoService = inject(MedicoService);
  private readonly changeDetector = inject(ChangeDetectorRef);
  pacientes: MedicoPaciente[] = [];
  pacientesFiltrados: MedicoPaciente[] = [];
  pesquisa = '';
  filtroTipoDiabetes = 'todos';
  filtroAlertas = 'todos';
  filtroNascimento = 'todos';
  loading = true;
  error = '';

  get pacientesComAlertas(): number {
    return this.pacientes.filter((paciente) => this.numeroAlertas(paciente) > 0).length;
  }

  get ultimoRegisto(): string | null {
    return this.pacientes
      .map((paciente) => paciente.ultimoRegisto)
      .filter((data): data is string => Boolean(data))
      .sort()
      .at(-1) || null;
  }

  get temFiltrosAtivos(): boolean {
    return Boolean(
      this.pesquisa.trim()
      || this.filtroTipoDiabetes !== 'todos'
      || this.filtroAlertas !== 'todos'
      || this.filtroNascimento !== 'todos'
    );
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
        this.pacientes = Array.isArray(pacientes) ? pacientes : [];
        this.aplicarFiltros();
      },
      error: () => {
        this.pacientes = [];
        this.pacientesFiltrados = [];
        this.error = 'Não foi possível carregar os pacientes. Tente novamente.';
      }
    });
  }

  aplicarFiltros(): void {
    const pesquisa = this.normalizar(this.pesquisa.trim());

    this.pacientesFiltrados = this.pacientes.filter((paciente) => {
      const alertasAtivos = this.numeroAlertas(paciente);
      const tipoDiabetes = this.normalizar(paciente.tipoDiabetes || 'Não registado');
      const estadoAlertas = alertasAtivos > 0 ? 'com alertas ativos' : 'sem alertas ativos';
      const correspondePesquisa = !pesquisa || [
        paciente.nome,
        paciente.email,
        paciente.tipoDiabetes,
        estadoAlertas
      ].some((valor) => this.normalizar(valor).includes(pesquisa));

      const correspondeTipo = this.filtroTipoDiabetes === 'todos'
        || (this.filtroTipoDiabetes === 'tipo-1' && tipoDiabetes === 'tipo 1')
        || (this.filtroTipoDiabetes === 'tipo-2' && tipoDiabetes === 'tipo 2')
        || (this.filtroTipoDiabetes === 'nao-registado' && (!paciente.tipoDiabetes || tipoDiabetes === 'nao registado'));
      const correspondeAlertas = this.filtroAlertas === 'todos'
        || (this.filtroAlertas === 'com-alertas' && alertasAtivos > 0)
        || (this.filtroAlertas === 'sem-alertas' && alertasAtivos === 0);
      const correspondeNascimento = this.filtroNascimento === 'todos'
        || (this.filtroNascimento === 'com-data' && Boolean(paciente.dataNascimento))
        || (this.filtroNascimento === 'sem-data' && !paciente.dataNascimento);

      return correspondePesquisa && correspondeTipo && correspondeAlertas && correspondeNascimento;
    });
  }

  limparFiltros(): void {
    this.pesquisa = '';
    this.filtroTipoDiabetes = 'todos';
    this.filtroAlertas = 'todos';
    this.filtroNascimento = 'todos';
    this.aplicarFiltros();
  }

  numeroAlertas(paciente: MedicoPaciente): number {
    const alertas = Number(paciente.alertasAtivos);
    return Number.isFinite(alertas) && alertas > 0 ? alertas : 0;
  }

  idade(dataNascimento?: string): string {
    if (!dataNascimento) return 'Não disponível';

    const nascimento = new Date(dataNascimento);
    if (Number.isNaN(nascimento.getTime())) return 'Não disponível';

    const hoje = new Date();
    let idade = hoje.getFullYear() - nascimento.getFullYear();
    const aindaNaoFezAnos = hoje.getMonth() < nascimento.getMonth()
      || (hoje.getMonth() === nascimento.getMonth() && hoje.getDate() < nascimento.getDate());

    if (aindaNaoFezAnos) idade--;
    return `${idade} anos`;
  }

  private normalizar(valor: unknown): string {
    return String(valor ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[_-]+/g, ' ')
      .toLowerCase()
      .trim();
  }
}

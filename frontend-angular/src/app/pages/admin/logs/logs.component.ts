import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SecurityLogService } from '../../../core/services/security-log.service';
import { SecurityLog } from '../../../shared/models/security-log.model';

@Component({
  selector: 'app-logs',
  imports: [CommonModule, FormsModule],
  template: `
    <section class="page-header">
      <span>Auditoria e segurança</span>
      <h1>Logs de segurança</h1>
      <p>Registo cronológico das ações administrativas e eventos relevantes.</p>
    </section>

    <div *ngIf="error" class="message error">{{ error }}</div>

    <section class="panel">
      <div class="toolbar">
        <input type="search" placeholder="Pesquisar tipo, utilizador ou descrição" [(ngModel)]="pesquisa">
        <button type="button" class="secondary" (click)="carregar()" [disabled]="loading">
          {{ loading ? 'A atualizar...' : 'Atualizar' }}
        </button>
      </div>

      <div class="table-wrap">
        <table>
          <thead><tr><th>Data</th><th>Tipo</th><th>Utilizador</th><th>Perfil</th><th>Descrição</th></tr></thead>
          <tbody>
            <tr *ngFor="let log of logsFiltrados; trackBy: trackByLog">
              <td>{{ log.dataHora | date:'dd/MM/yyyy HH:mm' }}</td>
              <td><span class="badge role">{{ label(log.tipo) }}</span></td>
              <td><strong>{{ log.nome || 'Sistema' }}</strong><small *ngIf="log.email">{{ log.email }}</small></td>
              <td>{{ label(log.role || 'sistema') }}</td>
              <td>{{ log.descricao }}</td>
            </tr>
            <tr *ngIf="!loading && !logsFiltrados.length"><td colspan="5">Não existem logs para apresentar.</td></tr>
          </tbody>
        </table>
      </div>
    </section>
  `
})
export class LogsComponent implements OnInit {
  private readonly logsService = inject(SecurityLogService);
  private readonly cdr = inject(ChangeDetectorRef);
  logs: SecurityLog[] = [];
  pesquisa = '';
  loading = false;
  error = '';

  get logsFiltrados(): SecurityLog[] {
    const termo = this.pesquisa.trim().toLowerCase();
    if (!termo) return this.logs;
    return this.logs.filter((log) =>
      `${log.tipo} ${log.nome || ''} ${log.email || ''} ${log.role || ''} ${log.descricao}`
        .toLowerCase()
        .includes(termo)
    );
  }

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.loading = true;
    this.error = '';
    this.logsService.list().subscribe({
      next: (logs) => {
        this.logs = Array.isArray(logs) ? logs : [];
        this.loading = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.error = 'Não foi possível carregar os logs de segurança.';
        this.loading = false;
        this.cdr.markForCheck();
      }
    });
  }

  label(valor: string): string {
    return valor.split('_').map((parte) => parte.charAt(0).toUpperCase() + parte.slice(1)).join(' ');
  }

  trackByLog(index: number, log: SecurityLog): string {
    return log._id || `${log.tipo}-${log.dataHora || index}`;
  }
}

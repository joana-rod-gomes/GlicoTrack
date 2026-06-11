import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { AlertService } from '../../../core/services/alert.service';
import { UserService } from '../../../core/services/user.service';
import { User } from '../../../shared/models/user.model';

@Component({
  selector: 'app-dashboard',
  imports: [CommonModule, RouterLink],
  template: `
    <section class="page-header">
      <span>Administração, Alertas e Interoperabilidade</span>
      <h1>Dashboard Administrativo</h1>
      <p>Visão geral do sistema.</p>
    </section>

    <section class="metrics">
      <article class="metric"><span>Utilizadores</span><strong>{{ totalUsers }}</strong></article>
      <article class="metric"><span>Pacientes</span><strong>{{ countRole('paciente') }}</strong></article>
      <article class="metric"><span>Médicos</span><strong>{{ countRole('medico') }}</strong></article>
      <article class="metric"><span>Administradores</span><strong>{{ countRole('admin') }}</strong></article>
      <article class="metric"><span>Alertas</span><strong>{{ totalAlerts }}</strong></article>
      <article class="metric"><span>Estado</span><strong>{{ status }}</strong></article>
    </section>

    <section class="cards-grid">
      <a class="admin-card" routerLink="/admin/users"><h2>Utilizadores</h2><p>Gerir perfis e estado de acesso.</p></a>
      <a class="admin-card" routerLink="/admin/alerts"><h2>Alertas</h2><p>Consultar alertas automáticos.</p></a>
      <a class="admin-card" routerLink="/admin/xml-export"><h2>Exportação XML/XSD</h2><p>Interoperabilidade por paciente.</p></a>
      <a class="admin-card" routerLink="/admin/logs"><h2>Logs de segurança</h2><p>Auditoria de ações críticas.</p></a>
    </section>
  `
})
export class DashboardComponent implements OnInit {
  private readonly users = inject(UserService);
  private readonly alerts = inject(AlertService);
  private readonly cdr = inject(ChangeDetectorRef);
  allUsers: User[] = [];
  totalAlerts: number | string = '...';
  status = 'A carregar';

  get totalUsers(): number {
  return this.allUsers.length;
}

  ngOnInit(): void {
  forkJoin({
    users: this.users.list().pipe(catchError(() => of([]))),
    alerts: this.alerts.list().pipe(catchError(() => of([])))
  }).subscribe(({ users, alerts }) => {
    this.allUsers = Array.isArray(users) ? [...users] : [];
    this.totalAlerts = Array.isArray(alerts) ? alerts.length : 0;
    this.status = 'Operacional';

    this.cdr.detectChanges();
  });
}

  countRole(role: string): number {
  return this.allUsers.filter((user) => user.role === role).length;
}
}

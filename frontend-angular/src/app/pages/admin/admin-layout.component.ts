import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="admin-layout">
      <aside class="sidebar">
        <div class="brand">GlycoTrack</div>
        <nav>
          <a routerLink="/admin/dashboard" routerLinkActive="active">Dashboard</a>
          <a routerLink="/admin/users" routerLinkActive="active">Utilizadores</a>
          <a routerLink="/admin/permissoes" routerLinkActive="active">Permissões</a>
          <a routerLink="/admin/alerts" routerLinkActive="active">Alertas</a>
          <a routerLink="/admin/xml-export" routerLinkActive="active">Exportação XML</a>
          <a routerLink="/admin/logs" routerLinkActive="active">Logs</a>
        </nav>
        <button type="button" (click)="logout()">Logout</button>
      </aside>
      <section class="admin-content">
        <router-outlet />
      </section>
    </div>
  `
})
export class AdminLayoutComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}

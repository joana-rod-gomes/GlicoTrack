import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-medico-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="admin-layout">
      <aside class="sidebar">
        <div class="brand">GlycoTrack</div>
        <nav>
          <a routerLink="/medico/pacientes" routerLinkActive="active">Os meus pacientes</a>
          <a routerLink="/medico/planos-refeicoes" routerLinkActive="active">Planos de Refeições</a>
          <a routerLink="/medico/alertas" routerLinkActive="active">Alertas clínicos</a>
          <a routerLink="/medico/exportacao-xml" routerLinkActive="active">Exportação XML</a>
          <a routerLink="/medico/perfil" routerLinkActive="active">Perfil</a>
        </nav>
        <button type="button" (click)="logout()">Logout</button>
      </aside>
      <section class="admin-content">
        <router-outlet />
      </section>
    </div>
  `
})
export class MedicoLayoutComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}

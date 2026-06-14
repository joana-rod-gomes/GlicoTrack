import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-paciente-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="admin-layout">
      <aside class="sidebar">
        <div class="brand">GlicoTrack</div>

        <nav>
          <a routerLink="/paciente/dashboard" routerLinkActive="active">Dashboard</a>
          <a routerLink="/paciente/refeicoes" routerLinkActive="active">Refeições</a>
          <a routerLink="/paciente/insulina" routerLinkActive="active">Insulina</a>
          <a routerLink="/paciente/atividades" routerLinkActive="active">Atividades</a>
          <a routerLink="/paciente/planos-refeicoes" routerLinkActive="active">Planos de refeição</a>
          <a routerLink="/paciente/alertas" routerLinkActive="active">Alertas</a>
          <a routerLink="/paciente/perfil" routerLinkActive="active">Perfil</a>
        </nav>

        <button type="button" (click)="logout()">Logout</button>
      </aside>

      <section class="admin-content">
        <router-outlet />
      </section>
    </div>
  `
})
export class PacienteLayoutComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}

import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-medico-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="medico-layout">
      <aside class="sidebar medico-sidebar">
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
      <section class="admin-content medico-content">
        <router-outlet />
      </section>
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }

    .medico-layout {
      min-height: 100vh;
    }

    .medico-sidebar {
      bottom: 0;
      height: 100vh;
      left: 0;
      overflow-y: auto;
      position: fixed;
      top: 0;
      width: 260px;
      z-index: 100;
    }

    .medico-content {
      margin-left: 260px;
      min-height: 100vh;
      min-width: 0;
      overflow-x: hidden;
    }

    @media (max-width: 760px) {
      .medico-sidebar {
        height: auto;
        min-height: auto;
        position: static;
        width: 100%;
      }

      .medico-content {
        margin-left: 0;
      }
    }
  `]
})
export class MedicoLayoutComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}

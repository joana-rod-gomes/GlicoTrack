import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { MedicoService } from '../../core/services/medico.service';
import { MedicoPacienteDetalhes } from '../../shared/models/medico-paciente-detalhes.model';

@Component({
  selector: 'app-medico-layout',
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="medico-layout">
      <aside class="sidebar medico-sidebar">
        <div class="sidebar-main">
        <div class="brand">GlycoTrack</div>
        <ng-container *ngIf="pacienteId; else semPaciente">
          <a class="back-patients back-button back-button-inverse" routerLink="/medico/pacientes">Voltar aos pacientes</a>
          <div class="selected-patient">
            <span>Paciente selecionado</span>
            <strong>{{ pacienteSelecionado?.nome || 'Paciente selecionado' }}</strong>
            <small>{{ pacienteSelecionado?.email || 'Dados indisponíveis' }}</small>
          </div>
          <nav>
            <span class="nav-group">Paciente</span>
            <a [routerLink]="['/medico/pacientes', pacienteId]" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Dados do paciente</a>
            <a [routerLink]="['/medico/pacientes', pacienteId, 'historico-alimentar-clinico']" routerLinkActive="active">Análise alimentar</a>
            <a [routerLink]="['/medico/pacientes', pacienteId, 'insulina']" routerLinkActive="active">Administrações de insulina</a>
            <a [routerLink]="['/medico/pacientes', pacienteId, 'atividade-fisica']" routerLinkActive="active">Atividade Física</a>
            <a [routerLink]="['/medico/pacientes', pacienteId, 'planos']" routerLinkActive="active">Planos de refeições</a>
            <a [routerLink]="['/medico/pacientes', pacienteId, 'exportar-xml']" routerLinkActive="active">Exportação XML</a>
          </nav>
        </ng-container>
        <ng-template #semPaciente>
          <nav>
            <a routerLink="/medico/pacientes" routerLinkActive="active">Os meus pacientes</a>
          </nav>
        </ng-template>
        <div *ngIf="contextError" class="context-error">{{ contextError }}</div>
        </div>
        <nav class="account-nav">
          <span class="nav-group">Conta</span>
          <a [routerLink]="pacienteId ? ['/medico/pacientes', pacienteId, 'perfil'] : ['/medico/perfil']" routerLinkActive="active">Perfil</a>
          <button type="button" (click)="logout()">Logout</button>
        </nav>
      </aside>
      <section class="admin-content medico-content">
        <router-outlet />
      </section>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      min-height: 100vh;
      min-height: 100dvh;
    }

    .medico-layout {
      min-height: 100vh;
      min-height: 100dvh;
    }

    .medico-sidebar {
      bottom: 0;
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
      gap: 12px;
      height: 100vh;
      height: 100dvh;
      justify-content: space-between;
      left: 0;
      overflow: hidden;
      padding: 20px;
      position: fixed;
      top: 0;
      width: 260px;
      z-index: 100;
    }

    .sidebar-main {
      display: flex;
      flex-direction: column;
      gap: 12px;
      min-height: 0;
    }

    .sidebar-main nav,
    .account-nav {
      gap: 5px;
    }

    .medico-sidebar a {
      padding-bottom: 8px;
      padding-top: 8px;
    }

    .back-patients {
      background: rgba(255, 255, 255, .1);
      border: 1px solid rgba(255, 255, 255, .18);
      border-radius: 8px;
      box-sizing: border-box;
      color: #fff;
      font-size: .875rem !important;
      font-weight: 750 !important;
      margin: 0;
      padding: 8px 10px !important;
      text-decoration: none;
      white-space: nowrap;
      width: 100% !important;
    }

    .selected-patient {
      background: rgba(255, 255, 255, .08);
      border-radius: 10px;
      display: grid;
      gap: 4px;
      margin-bottom: 0;
      overflow-wrap: anywhere;
      padding: 11px;
    }

    .selected-patient span, .nav-group {
      color: #b9d8cc;
      font-size: .68rem;
      font-weight: 800;
      letter-spacing: .08em;
      text-transform: uppercase;
    }

    .selected-patient strong { color: #fff; }
    .selected-patient small { color: #d8ebe3; }
    .nav-group { display: block; margin: 8px 12px 3px; }
    .context-error { color: #fde7c2; font-size: .75rem; margin: 8px 0 12px; }

    .account-nav {
      border-top: 1px solid rgba(255, 255, 255, .14);
      flex: 0 0 auto;
      padding-top: 8px;
    }

    .account-nav .nav-group {
      margin-top: 12px;
    }

    .account-nav button {
      margin-top: 0;
      width: 100%;
    }

    .medico-content {
      margin-left: 260px;
      min-height: 100vh;
      min-height: 100dvh;
      min-width: 0;
      overflow-x: hidden;
    }

    @media (max-width: 760px) {
      .medico-sidebar {
        width: 220px;
      }

      .medico-content {
        margin-left: 220px;
      }
    }

    @media (max-height: 720px) {
      .medico-sidebar {
        gap: 8px;
        padding: 12px 16px;
      }

      .sidebar-main {
        gap: 7px;
      }

      .medico-sidebar a {
        font-size: .82rem;
        padding-bottom: 6px;
        padding-top: 6px;
      }

      .selected-patient {
        padding: 8px 10px;
      }

      .selected-patient small {
        display: none;
      }

      .nav-group {
        margin-top: 4px;
      }

      .account-nav {
        padding-top: 5px;
      }

      .account-nav .nav-group {
        margin-top: 3px;
      }

      .account-nav button {
        min-height: 34px;
        padding-bottom: 6px;
        padding-top: 6px;
      }
    }
  `]
})
export class MedicoLayoutComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly medicoService = inject(MedicoService);
  pacienteId = '';
  pacienteSelecionado: MedicoPacienteDetalhes | null = null;
  contextError = '';

  ngOnInit(): void {
    this.atualizarContexto(this.router.url);
    this.router.events.pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => this.atualizarContexto(event.urlAfterRedirects));
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }

  private atualizarContexto(url: string): void {
    const match = url.match(/^\/medico\/pacientes\/([^/?#]+)/);
    const pacienteId = match ? decodeURIComponent(match[1]) : '';
    if (pacienteId === this.pacienteId) return;

    this.pacienteId = pacienteId;
    this.pacienteSelecionado = null;
    this.contextError = '';
    if (!pacienteId) return;

    this.medicoService.getPacienteById(pacienteId).subscribe({
      next: (paciente) => {
        if (this.pacienteId === pacienteId) this.pacienteSelecionado = paciente;
      },
      error: () => {
        if (this.pacienteId === pacienteId) this.contextError = 'Não foi possível carregar o resumo do paciente.';
      }
    });
  }
}

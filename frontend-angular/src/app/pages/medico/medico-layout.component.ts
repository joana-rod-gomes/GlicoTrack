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
            <a [routerLink]="['/medico/pacientes', pacienteId, 'planos']" routerLinkActive="active">Planos de refeições</a>
            <a [routerLink]="['/medico/pacientes', pacienteId, 'historico-alimentar']" routerLinkActive="active">Histórico alimentar</a>
            <a [routerLink]="['/medico/pacientes', pacienteId, 'alertas']" routerLinkActive="active">Alertas clínicos</a>
            <a [routerLink]="['/medico/pacientes', pacienteId, 'recomendacoes']" routerLinkActive="active">Recomendações clínicas</a>
            <a [routerLink]="['/medico/pacientes', pacienteId, 'exportar-xml']" routerLinkActive="active">Exportação XML</a>
          </nav>
        </ng-container>
        <ng-template #semPaciente>
          <nav>
            <a routerLink="/medico/pacientes" routerLinkActive="active">Os meus pacientes</a>
          </nav>
        </ng-template>
        <div *ngIf="contextError" class="context-error">{{ contextError }}</div>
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
    }

    .medico-layout {
      min-height: 100vh;
    }

    .medico-sidebar {
      bottom: 0;
      display: flex;
      flex-direction: column;
      height: 100vh;
      left: 0;
      overflow-y: auto;
      position: fixed;
      top: 0;
      width: 260px;
      z-index: 100;
    }

    .back-patients {
      background: rgba(255, 255, 255, .1);
      border: 1px solid rgba(255, 255, 255, .18);
      border-radius: 8px;
      box-sizing: border-box;
      color: #fff;
      font-size: .875rem !important;
      font-weight: 750 !important;
      margin: 0 0 16px;
      padding: 8px 10px !important;
      text-decoration: none;
      white-space: nowrap;
      width: 100% !important;
    }

    .selected-patient {
      background: rgba(255, 255, 255, .08);
      border-radius: 10px;
      display: grid;
      gap: 5px;
      margin-bottom: 18px;
      overflow-wrap: anywhere;
      padding: 14px;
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
    .nav-group { display: block; margin: 16px 12px 5px; }
    .context-error { color: #fde7c2; font-size: .75rem; margin: 8px 0 12px; }

    .account-nav {
      border-top: 1px solid rgba(255, 255, 255, .14);
      margin-top: auto;
      padding-top: 4px;
    }

    .account-nav .nav-group {
      margin-top: 12px;
    }

    .account-nav button {
      width: 100%;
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

      .account-nav {
        margin-top: 16px;
      }

      .medico-content {
        margin-left: 0;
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

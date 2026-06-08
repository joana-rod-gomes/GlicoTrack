import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { catchError, of } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';

@Component({
  selector: 'app-support',
  imports: [CommonModule],
  template: `
    <section class="page-header">
      <span>Suporte técnico</span>
      <h1>Estado do Sistema</h1>
      <p>Área simples para observabilidade e apoio durante a demonstração.</p>
    </section>

    <section class="cards-grid">
      <article class="info-card">
        <strong>Backend</strong>
        <span>{{ api.baseUrl }}</span>
      </article>
      <article class="info-card">
        <strong>Estado da API</strong>
        <span>{{ apiStatus }}</span>
      </article>
      <article class="info-card">
        <strong>Último teste</strong>
        <span>{{ lastCheck || 'Ainda não testado' }}</span>
      </article>
    </section>

    <section class="panel">
      <div class="section-title">
        <div>
          <span class="eyebrow">Ligação à backend</span>
          <h2>Teste rápido</h2>
        </div>
        <button type="button" (click)="checkApi()">Testar API</button>
      </div>
      <div *ngIf="message" class="message" [class.error]="isError">{{ message }}</div>
      <p class="muted">
        Esta página não implementa tickets reais. Para reportar problemas, indicar
        rota, hora aproximada, utilizador usado no teste e mensagem apresentada.
      </p>
    </section>
  `
})
export class SupportComponent {
  private readonly http = inject(HttpClient);
  readonly api = inject(ApiService);
  apiStatus = 'Não testado';
  lastCheck = '';
  message = '';
  isError = false;

  checkApi(): void {
    this.http.get(`${this.api.baseUrl}/api/auth/me`).pipe(
      catchError((error) => of(error))
    ).subscribe((result) => {
      this.lastCheck = new Date().toLocaleString('pt-PT');
      if (result?.status && result.status >= 400) {
        this.apiStatus = result.status === 401 || result.status === 403 ? 'API acessível, sessão recusada' : 'Erro na API';
        this.message = 'A backend respondeu, mas o pedido não foi autorizado ou falhou.';
        this.isError = result.status !== 401 && result.status !== 403;
        return;
      }

      this.apiStatus = 'Operacional';
      this.message = 'A backend respondeu com sucesso.';
      this.isError = false;
    });
  }
}

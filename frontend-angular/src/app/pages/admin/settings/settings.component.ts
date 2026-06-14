import { CommonModule } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-settings',
  imports: [CommonModule],
  template: `
    <section class="page-header">
      <span>Configurações do sistema</span>
      <h1>Parâmetros da Plataforma</h1>
      <p>Resumo técnico dos parâmetros usados pelo backoffice administrativo.</p>
    </section>

    <section class="settings-grid">
      <article class="info-card">
        <strong>URL da API</strong>
        <span>{{ api.baseUrl }}</span>
      </article>
      <article class="info-card">
        <strong>Autenticação</strong>
        <span>{{ authState() }}</span>
      </article>
      <article class="info-card">
        <strong>Role atual</strong>
        <span>{{ role() }}</span>
      </article>
      <article class="info-card">
        <strong>Tempo de sessão</strong>
        <span>Gerido pela validade do JWT</span>
      </article>
      <article class="info-card">
        <strong>Versão da aplicação</strong>
        <span>Backoffice académico 1.0</span>
      </article>
      <article class="info-card">
        <strong>Interoperabilidade XML/XSD</strong>
        <span>Validação XSD na exportação e importação</span>
      </article>
    </section>

    <section class="panel">
      <span class="eyebrow">Permissões ativas</span>
      <ul class="permission-list">
        <li>Paciente: acesso restrito aos próprios dados.</li>
        <li>Médico: acesso restrito a pacientes associados.</li>
        <li>Administrador: acesso ao backoffice, utilizadores, alertas, XML e auditoria.</li>
      </ul>
    </section>
  `
})
export class SettingsComponent {
  readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);

  readonly authState = computed(() => this.auth.isAuthenticated() ? 'Sessão autenticada' : 'Sem sessão ativa');
  readonly role = computed(() => this.auth.getRole() || 'Sem role');
}

import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { UserRole } from '../../../shared/models/user.model';

type PermissionStatus = 'Permitido' | 'Restrito' | 'Bloqueado';
type FeatureKey =
  | 'registos'
  | 'historico'
  | 'pacientes'
  | 'alertas'
  | 'utilizadores'
  | 'perfis'
  | 'exportacao'
  | 'logs'
  | 'admin';

interface PermissionRow {
  feature: string;
  paciente: PermissionStatus;
  medico: PermissionStatus;
  admin: PermissionStatus;
}

interface FeatureOption {
  key: FeatureKey;
  label: string;
}

@Component({
  selector: 'app-permissions',
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <section class="page-header">
      <span>Administração e segurança</span>
      <h1>Gestão de Perfis e Permissões</h1>
      <p>
        Visão demonstrativa das regras de acesso aplicadas por perfil na plataforma
        de monitorização da diabetes.
      </p>
    </section>

    <section class="session-card">
      <div>
        <span class="eyebrow">Sessão atual</span>
        <h2>{{ currentUserName() }}</h2>
        <p>{{ currentUserEmail() }}</p>
      </div>
      <div class="session-meta">
        <span class="permission-badge permission-allowed" *ngIf="isAuthenticated()">Autenticado</span>
        <span class="permission-badge permission-blocked" *ngIf="!isAuthenticated()">Sem sessão</span>
        <span class="badge type">{{ currentRole() }}</span>
      </div>
    </section>

    <section class="panel">
      <div class="section-title">
        <div>
          <span class="eyebrow">Matriz de permissões</span>
          <h2>Perfis da aplicação</h2>
        </div>
        <a routerLink="/admin/users" class="text-link">Abrir gestão de utilizadores</a>
      </div>

      <div class="table-wrap">
        <table class="permission-matrix">
          <thead>
            <tr>
              <th>Funcionalidade</th>
              <th>Paciente</th>
              <th>Médico</th>
              <th>Administrador</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let row of permissionRows">
              <td class="wide">{{ row.feature }}</td>
              <td><span class="permission-badge" [ngClass]="statusClass(row.paciente)">{{ row.paciente }}</span></td>
              <td><span class="permission-badge" [ngClass]="statusClass(row.medico)">{{ row.medico }}</span></td>
              <td><span class="permission-badge" [ngClass]="statusClass(row.admin)">{{ row.admin }}</span></td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="rules-grid">
      <article class="rule-card" *ngFor="let rule of securityRules">
        <span class="eyebrow">{{ rule.profile }}</span>
        <h2>{{ rule.title }}</h2>
        <ul class="permission-list">
          <li *ngFor="let item of rule.items">{{ item }}</li>
        </ul>
      </article>
    </section>

    <section class="panel access-simulator">
      <div class="section-title">
        <div>
          <span class="eyebrow">Simulador</span>
          <h2>Validar acesso por perfil</h2>
        </div>
      </div>

      <div class="form-grid">
        <label>
          Perfil
          <select [ngModel]="selectedRole()" (ngModelChange)="selectedRole.set($event)">
            <option value="paciente">Paciente</option>
            <option value="medico">Médico</option>
            <option value="admin">Administrador</option>
          </select>
        </label>

        <label>
          Funcionalidade
          <select [ngModel]="selectedFeature()" (ngModelChange)="selectedFeature.set($event)">
            <option *ngFor="let feature of simulatorFeatures" [value]="feature.key">{{ feature.label }}</option>
          </select>
        </label>
      </div>

      <div class="simulator-result">
        <span class="permission-badge" [ngClass]="statusClass(accessResult().status)">
          {{ accessResult().status }}
        </span>
        <p>{{ accessResult().explanation }}</p>
      </div>
    </section>
  `
})
export class PermissionsComponent {
  private readonly auth = inject(AuthService);

  readonly selectedRole = signal<UserRole>('admin');
  readonly selectedFeature = signal<FeatureKey>('admin');

  readonly permissionRows: PermissionRow[] = [
    { feature: 'Registar glicemia, refeições, insulina e atividade física', paciente: 'Permitido', medico: 'Bloqueado', admin: 'Bloqueado' },
    { feature: 'Consultar histórico próprio', paciente: 'Permitido', medico: 'Bloqueado', admin: 'Bloqueado' },
    { feature: 'Consultar pacientes associados', paciente: 'Bloqueado', medico: 'Restrito', admin: 'Permitido' },
    { feature: 'Consultar alertas clínicos', paciente: 'Restrito', medico: 'Restrito', admin: 'Permitido' },
    { feature: 'Gerir utilizadores', paciente: 'Bloqueado', medico: 'Bloqueado', admin: 'Permitido' },
    { feature: 'Alterar perfis de acesso', paciente: 'Bloqueado', medico: 'Bloqueado', admin: 'Permitido' },
    { feature: 'Gerir permissões', paciente: 'Bloqueado', medico: 'Bloqueado', admin: 'Permitido' },
    { feature: 'Exportar relatório XML', paciente: 'Restrito', medico: 'Restrito', admin: 'Permitido' },
    { feature: 'Consultar logs de segurança', paciente: 'Bloqueado', medico: 'Bloqueado', admin: 'Permitido' },
    { feature: 'Aceder à área administrativa', paciente: 'Bloqueado', medico: 'Bloqueado', admin: 'Permitido' }
  ];

  readonly securityRules = [
    {
      profile: 'Paciente',
      title: 'Acesso aos próprios dados',
      items: ['Regista dados pessoais de saúde', 'Consulta apenas informação própria', 'Não acede a operações administrativas']
    },
    {
      profile: 'Médico',
      title: 'Acesso clínico restrito',
      items: ['Consulta apenas pacientes associados', 'Acompanha alertas e histórico clínico autorizado', 'Não gere perfis nem permissões']
    },
    {
      profile: 'Administrador',
      title: 'Controlo operacional',
      items: ['Gere utilizadores e perfis', 'Consulta alertas e logs de segurança', 'Exporta XML para interoperabilidade']
    }
  ];

  readonly simulatorFeatures: FeatureOption[] = [
    { key: 'registos', label: 'Registar dados de saúde' },
    { key: 'historico', label: 'Consultar histórico' },
    { key: 'pacientes', label: 'Consultar pacientes associados' },
    { key: 'alertas', label: 'Consultar alertas' },
    { key: 'utilizadores', label: 'Gerir utilizadores' },
    { key: 'perfis', label: 'Alterar perfis' },
    { key: 'exportacao', label: 'Exportar XML' },
    { key: 'logs', label: 'Consultar logs' },
    { key: 'admin', label: 'Aceder à área administrativa' }
  ];

  readonly accessResult = computed(() => this.evaluateAccess(this.selectedRole(), this.selectedFeature()));
  readonly currentUserName = computed(() => this.auth.getUser()?.name || 'Utilizador não identificado');
  readonly currentUserEmail = computed(() => this.auth.getUser()?.email || 'Sem email guardado');
  readonly currentRole = computed(() => this.roleLabel(this.auth.getRole()));
  readonly isAuthenticated = computed(() => this.auth.isAuthenticated());

  statusClass(status: PermissionStatus): string {
    return {
      Permitido: 'permission-allowed',
      Restrito: 'permission-restricted',
      Bloqueado: 'permission-blocked'
    }[status];
  }

  private evaluateAccess(role: UserRole, feature: FeatureKey): { status: PermissionStatus; explanation: string } {
    const rules: Record<UserRole, Record<FeatureKey, { status: PermissionStatus; explanation: string }>> = {
      paciente: {
        registos: { status: 'Permitido', explanation: 'O paciente pode registar os seus próprios dados de saúde.' },
        historico: { status: 'Permitido', explanation: 'O paciente consulta apenas o próprio histórico.' },
        pacientes: { status: 'Bloqueado', explanation: 'Pacientes não consultam dados de outros pacientes.' },
        alertas: { status: 'Restrito', explanation: 'O acesso fica limitado aos alertas associados ao próprio paciente.' },
        utilizadores: { status: 'Bloqueado', explanation: 'A gestão de utilizadores é exclusiva do administrador.' },
        perfis: { status: 'Bloqueado', explanation: 'Pacientes não podem alterar perfis de acesso.' },
        exportacao: { status: 'Restrito', explanation: 'A exportação depende da autorização e do contexto do próprio paciente.' },
        logs: { status: 'Bloqueado', explanation: 'Logs de segurança são informação administrativa.' },
        admin: { status: 'Bloqueado', explanation: 'A área administrativa exige role admin.' }
      },
      medico: {
        registos: { status: 'Bloqueado', explanation: 'O médico não regista dados pessoais em nome do paciente nesta área.' },
        historico: { status: 'Restrito', explanation: 'O médico consulta histórico apenas de pacientes associados.' },
        pacientes: { status: 'Restrito', explanation: 'O acesso é limitado aos pacientes associados ao médico.' },
        alertas: { status: 'Restrito', explanation: 'O médico consulta alertas dentro do seu contexto clínico autorizado.' },
        utilizadores: { status: 'Bloqueado', explanation: 'Médicos não gerem contas de utilizador.' },
        perfis: { status: 'Bloqueado', explanation: 'Alteração de perfis é responsabilidade administrativa.' },
        exportacao: { status: 'Restrito', explanation: 'A exportação XML depende do paciente associado e da autorização.' },
        logs: { status: 'Bloqueado', explanation: 'Logs de segurança não fazem parte da área médica.' },
        admin: { status: 'Bloqueado', explanation: 'Médicos não acedem à área administrativa.' }
      },
      admin: {
        registos: { status: 'Bloqueado', explanation: 'O administrador gere a plataforma, mas não substitui registos clínicos do paciente.' },
        historico: { status: 'Bloqueado', explanation: 'Histórico clínico direto não é uma operação administrativa de rotina.' },
        pacientes: { status: 'Permitido', explanation: 'O administrador pode supervisionar entidades e associações da plataforma.' },
        alertas: { status: 'Permitido', explanation: 'O administrador pode consultar alertas para monitorização operacional.' },
        utilizadores: { status: 'Permitido', explanation: 'O administrador pode gerir utilizadores.' },
        perfis: { status: 'Permitido', explanation: 'O administrador pode alterar perfis conforme as regras existentes.' },
        exportacao: { status: 'Permitido', explanation: 'O administrador pode exportar XML para interoperabilidade.' },
        logs: { status: 'Permitido', explanation: 'O administrador pode auditar logs de segurança.' },
        admin: { status: 'Permitido', explanation: 'A área administrativa está disponível para role admin.' }
      }
    };

    return rules[role][feature];
  }

  private roleLabel(role: string | null): string {
    return {
      admin: 'Administrador',
      medico: 'Médico',
      paciente: 'Paciente'
    }[role || ''] || 'Sem role';
  }
}

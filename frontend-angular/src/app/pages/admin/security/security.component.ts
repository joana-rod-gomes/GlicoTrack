import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';

type SecurityStatus = 'Implementado' | 'Parcial' | 'Não implementado';

interface SecurityItem {
  title: string;
  status: SecurityStatus;
  description: string;
}

@Component({
  selector: 'app-security',
  imports: [CommonModule],
  template: `
    <section class="page-header">
      <span>Segurança e conformidade</span>
      <h1>Resumo de Segurança</h1>
      <p>
        Visão académica dos mecanismos de autenticação, autorização e auditoria
        usados na plataforma.
      </p>
    </section>

    <section class="cards-grid">
      <article class="admin-card" *ngFor="let item of items">
        <div class="card-heading">
          <h2>{{ item.title }}</h2>
          <span class="badge" [ngClass]="statusClass(item.status)">{{ item.status }}</span>
        </div>
        <p>{{ item.description }}</p>
      </article>
    </section>

    <section class="panel">
      <span class="eyebrow">Nota de âmbito</span>
      <p class="muted">
        Esta página descreve mecanismos presentes no projeto e evita declarar
        conformidade legal completa. A validação formal de RGPD ou normas clínicas
        exigiria análise documental e organizacional adicional.
      </p>
    </section>
  `
})
export class SecurityComponent {
  readonly items: SecurityItem[] = [
    {
      title: 'Autenticação JWT',
      status: 'Implementado',
      description: 'O login guarda uma sessão com token JWT e as rotas privadas usam autenticação.'
    },
    {
      title: 'Passwords com hash',
      status: 'Implementado',
      description: 'A responsabilidade é da backend; o frontend não guarda nem mostra passwords.'
    },
    {
      title: 'Controlo de acesso por perfil',
      status: 'Implementado',
      description: 'Paciente, médico e administrador têm permissões separadas por role.'
    },
    {
      title: 'Proteção de páginas privadas',
      status: 'Implementado',
      description: 'As rotas /admin exigem autenticação e role admin através de guards Angular.'
    },
    {
      title: 'Logout seguro',
      status: 'Implementado',
      description: 'O logout remove token, utilizador e role guardados localmente.'
    },
    {
      title: 'Mensagens de erro seguras',
      status: 'Parcial',
      description: 'As páginas mostram mensagens gerais sem expor token, password ou dados sensíveis.'
    },
    {
      title: 'Logs de auditoria',
      status: 'Parcial',
      description: 'A página de logs usa /api/security-logs quando o endpoint está disponível.'
    },
    {
      title: 'Exportação XML/XSD',
      status: 'Implementado',
      description: 'A backend valida contra XSD o XML gerado na exportação e os ficheiros externos na importação.'
    }
  ];

  statusClass(status: SecurityStatus): string {
    return {
      Implementado: 'ok',
      Parcial: 'warning',
      'Não implementado': 'fail'
    }[status];
  }
}

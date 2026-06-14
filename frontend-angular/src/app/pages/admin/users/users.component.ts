import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { UserService, UserPayload } from '../../../core/services/user.service';
import { User, UserRole } from '../../../shared/models/user.model';

@Component({
  selector: 'app-users',
  imports: [CommonModule, FormsModule],
  template: `
    <section class="page-header">
      <span>Gestão administrativa</span>
      <h1>Utilizadores</h1>
      <p>Listagem e edição dos utilizadores registados.</p>
    </section>

    <div *ngIf="message" class="message" [class.error]="isError" [class.success]="!isError">{{ message }}</div>

    <section class="panel">
      <div class="toolbar">
        <input placeholder="Pesquisar nome/email" [(ngModel)]="search">
        <select [(ngModel)]="roleFilter">
          <option value="">Todos os perfis</option>
          <option value="paciente">Paciente</option>
          <option value="medico">Médico</option>
          <option value="admin">Administrador</option>
        </select>
        <select [(ngModel)]="stateFilter">
          <option value="">Todos os estados</option>
          <option value="ativo">Ativo</option>
          <option value="inativo">Inativo</option>
        </select>
        <button type="button" (click)="openCreate()">Novo utilizador</button>
      </div>

      <form *ngIf="showForm" class="form-card" (ngSubmit)="save()">
        <h2>{{ editing ? 'Editar utilizador' : 'Novo utilizador' }}</h2>
        <div class="form-grid">
          <label>Nome<input [(ngModel)]="form.name" name="name" required></label>
          <label>Email<input type="email" [(ngModel)]="form.email" name="email" required></label>
          <label *ngIf="!editing">Password<input type="password" [(ngModel)]="form.password" name="password" autocomplete="new-password"></label>
          <label>Perfil
            <select [(ngModel)]="form.role" name="role" required [disabled]="!!editing">
              <option value="paciente">Paciente</option>
              <option value="medico">Médico</option>
              <option value="admin">Administrador</option>
            </select>
          </label>
          <label *ngIf="!editing && form.role === 'medico'">Cédula profissional<input [(ngModel)]="form.numeroCedulaProfissional" name="cedula"></label>
          <label>Estado <select [(ngModel)]="form.ativo" name="ativo">
            <option [ngValue]="true">Ativo</option>
            <option [ngValue]="false">Inativo</option>
          </select>
        </label>
        </div>
        <div class="actions">
          <button type="submit">Guardar</button>
          <button type="button" class="secondary" (click)="cancel()">Cancelar</button>
        </div>
      </form>

      <div class="table-wrap">
        <table>
          <thead><tr><th>Nome</th><th>Email</th><th>Perfil</th><th>Estado</th><th>Criado em</th><th class="actions-cell">Ações</th></tr></thead>
          <tbody>
            <tr *ngFor="let user of usersPaginados; trackBy: trackByUserId">
              <td>{{ user.name }}</td>
              <td>{{ user.email }}</td>
              <td><span class="badge role">{{ roleLabel(user.role) }}</span></td>
              <td><span class="badge" [class.ok]="user.ativo !== false" [class.fail]="user.ativo === false">{{ user.ativo === false ? 'Inativo' : 'Ativo' }}</span></td>
              <td>{{ user.createdAt | date:'dd/MM/yyyy' }}</td>
              <td class="actions-cell">
                <div class="table-actions">
                  <button type="button" class="icon-action-btn icon-action-edit" title="Editar" aria-label="Editar" (click)="openEdit(user)"><i class="bi bi-pencil-fill" aria-hidden="true"></i></button>
                  <button type="button"
                  class="secondary"
                  (click)="toggleEstado(user)">
                  {{ user.ativo === false ? 'Ativar' : 'Desativar' }}
                </button>
                </div>
              </td>
            </tr>
          </tbody>
               </table>
      </div>

      <div class="pagination-container">

  <button
    class="btn btn-outline-secondary"
    (click)="paginaAnterior()"
    [disabled]="paginaAtual === 1">
    ◀ Anterior
  </button>

  <span>
    Página {{ paginaAtual }} de {{ totalPaginas }}
  </span>

  <button
    class="btn btn-outline-secondary"
    (click)="proximaPagina()"
    [disabled]="paginaAtual === totalPaginas">
    Seguinte ▶
  </button>

</div>
      
    </section>
  `
})
export class UsersComponent implements OnInit {
  private readonly userService = inject(UserService);
  private readonly cdr = inject(ChangeDetectorRef);
  users: User[] = [];
  search = '';
  roleFilter = '';
  stateFilter = '';
  showForm = false;
  editing: User | null = null;
  message = '';
  isError = false;
  form: UserPayload = { name: '', email: '', password: '', role: 'paciente', ativo: true };
  paginaAtual = 1;
  itensPorPagina = 10;

  get filteredUsers(): User[] {
    return this.users.filter((user) => {
      const searchMatch = `${user.name} ${user.email}`.toLowerCase().includes(this.search.toLowerCase());
      const roleMatch = !this.roleFilter || user.role === this.roleFilter;
      const stateMatch = !this.stateFilter || (this.stateFilter === 'ativo' ? user.ativo !== false : user.ativo === false);
      return searchMatch && roleMatch && stateMatch;
    });
  }
get usersPaginados(): User[] {
  const inicio = (this.paginaAtual - 1) * this.itensPorPagina;
  const fim = inicio + this.itensPorPagina;

  return this.filteredUsers.slice(inicio, fim);
}

get totalPaginas(): number {
  return Math.ceil(this.filteredUsers.length / this.itensPorPagina) || 1;
}

paginaAnterior(): void {
  if (this.paginaAtual > 1) {
    this.paginaAtual--;
  }
}

proximaPagina(): void {
  if (this.paginaAtual < this.totalPaginas) {
    this.paginaAtual++;
  }
}
  ngOnInit(): void {
    this.load();
  }

 load(): void {
  this.message = '';

  this.userService.list().subscribe({
    next: (users) => {
      this.users = [...users];
      this.cdr.detectChanges();
    },
    error: () => this.setMessage('Não foi possível carregar utilizadores.', true)
  });
}
  openCreate(): void {
  this.editing = null;
  this.form = {
    name: '',
    email: '',
    password: '',
    role: 'paciente',
    ativo: true
  };
  this.showForm = true;
}

  openEdit(user: User): void {
    this.editing = user;
    this.form = { name: user.name, email: user.email, role: user.role, ativo: user.ativo !== false };
    this.showForm = true;
  }

  cancel(): void {
    this.showForm = false;
  }

  save(): void {
    const error = this.validate();
    if (error) {
      this.setMessage(error, true);
      return;
    }

    const request = this.editing?._id
      ? this.userService.update(this.editing._id, this.form)
      : this.userService.create(this.form);

    request.subscribe({
      next: () => {
        this.setMessage('Utilizador guardado com sucesso.', false);
        this.showForm = false;
        this.load();
      },
      error: () => this.setMessage('Não foi possível guardar o utilizador.', true)
    });
  }

  disable(user: User): void {
    if (!user._id || !confirm(`Desativar ${user.email}?`)) {
      return;
    }

    this.userService.disable(user._id).subscribe({
      next: () => {
        this.setMessage('Utilizador desativado.', false);
        this.load();
      },
      error: () => this.setMessage('Não foi possível desativar utilizador.', true)
    });
  }

  roleLabel(role: UserRole): string {
    return role === 'admin' ? 'Administrador' : role === 'medico' ? 'Médico' : 'Paciente';
  }

  trackByUserId(index: number, user: User): string {
    return user._id || index.toString();
  }

  private validate(): string | null {
    if (!this.form.name.trim()) return 'Nome obrigatório.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.form.email)) return 'Email inválido.';
    if (!this.form.role) return 'Perfil obrigatório.';
    if (!this.editing && !this.form.password) return 'Password obrigatória.';
    if (!this.editing && this.form.role === 'medico' && !this.form.numeroCedulaProfissional) return 'Cédula obrigatória para médico.';
    return null;
  }

  private setMessage(message: string, isError: boolean): void {
    this.message = message;
    this.isError = isError;
  }
  toggleEstado(user: User): void {

  if (!user._id) {
    return;
  }

  const novoEstado = !(user.ativo !== false);

  this.userService.update(user._id, {
    ativo: novoEstado
  }).subscribe({
    next: () => {
      this.setMessage(
        novoEstado ? 'Utilizador ativado.' : 'Utilizador desativado.',
        false
      );

      this.load();
    },
    error: () => {
      this.setMessage(
        'Não foi possível alterar o estado do utilizador.',
        true
      );
    }
  });
}
}

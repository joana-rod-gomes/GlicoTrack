import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <main class="login-page">
      <section class="login-card">
        <div class="login-media">
          <h1>GlycoTrack</h1>
          <p>Plataforma de acompanhamento da diabetes.</p>
        </div>
        <form class="login-form" (ngSubmit)="submit()">
          <span class="eyebrow">Área reservada</span>
          <h2>Entrar</h2>
          <p class="muted">Use as credenciais reais da backend.</p>

          <label>Email</label>
          <input type="email" name="email" [(ngModel)]="email" required autocomplete="email">

          <label>Password</label>
          <input type="password" name="password" [(ngModel)]="password" required autocomplete="current-password">
          <a class="text-link forgot-link" routerLink="/forgot-password">Esqueceu-se da sua palavra-passe?</a>

          <div *ngIf="message" class="message error">{{ message }}</div>

          <button type="submit" [disabled]="loading">{{ loading ? 'A entrar...' : 'Entrar' }}</button>
        </form>
      </section>
    </main>
  `,
  styles: [`
    .forgot-link {
      font-size: 0.88rem;
      font-weight: 600;
      justify-self: end;
      margin-top: -4px;
    }
  `]
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  email = '';
  password = '';
  loading = false;
  message = '';

  submit(): void {
    this.message = '';

    if (!this.email || !this.password) {
      this.message = 'Preencha o email e a password.';
      return;
    }

    this.loading = true;
    this.auth.login(this.email.trim(), this.password).subscribe({
      next: (response) => {
        this.loading = false;

        if (response.user.role === 'admin') {
          this.router.navigate(['/admin/dashboard']);
          return;
        }

        if (response.user.role === 'medico') {
          this.router.navigate(['/medico/pacientes']);
          return;
        }

        this.message = `Login efetuado, mas a área ${response.user.role} ainda não existe nesta versão Angular.`;
      },
      error: () => {
        this.loading = false;
        this.message = 'Credenciais inválidas ou backend indisponível.';
      }
    });
  }
}

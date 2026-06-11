import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-forgot-password',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './forgot-password.component.html',
  styleUrl: './forgot-password.component.css'
})
export class ForgotPasswordComponent {
  private readonly auth = inject(AuthService);
  private readonly changeDetector = inject(ChangeDetectorRef);
  email = '';
  loading = false;
  success = '';
  error = '';

  get emailValido(): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email.trim());
  }

  enviar(): void {
    const email = this.email.trim().toLowerCase();

    if (!this.emailValido) {
      this.error = 'Introduza um email válido.';
      return;
    }

    this.loading = true;
    this.error = '';
    this.success = '';
    this.auth.forgotPassword(email).pipe(finalize(() => {
      this.loading = false;
      this.changeDetector.markForCheck();
    })).subscribe({
      next: (response) => {
        this.success = response.message;
        this.email = '';
      },
      error: (requestError: HttpErrorResponse) => {
        this.error = requestError.status === 404
          ? requestError.error?.message || 'Não existe nenhuma conta registada com este email.'
          : requestError.error?.message || 'Não foi possível processar o pedido. Tente novamente mais tarde.';
      }
    });
  }
}

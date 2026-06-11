import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { PASSWORD_POLICY_MESSAGE, evaluatePasswordPolicy, isStrongPassword } from '../../shared/utils/password-policy';

@Component({
  selector: 'app-reset-password',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './reset-password.component.html',
  styleUrl: './reset-password.component.css'
})
export class ResetPasswordComponent {
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly changeDetector = inject(ChangeDetectorRef);
  token = this.route.snapshot.paramMap.get('token') || this.route.snapshot.queryParamMap.get('token') || '';
  novaPassword = '';
  confirmarPassword = '';
  loading = false;
  success = false;
  error = '';

  get passwordPolicy() {
    return evaluatePasswordPolicy(this.novaPassword);
  }

  get valido(): boolean {
    return Boolean(this.token && isStrongPassword(this.novaPassword) && this.novaPassword === this.confirmarPassword);
  }

  guardar(): void {
    if (!this.valido) {
      this.error = !isStrongPassword(this.novaPassword) ? PASSWORD_POLICY_MESSAGE : 'As palavras-passe não coincidem.';
      return;
    }

    this.loading = true;
    this.error = '';
    this.auth.resetPassword(this.token, this.novaPassword).pipe(finalize(() => {
      this.loading = false;
      this.novaPassword = '';
      this.confirmarPassword = '';
      this.changeDetector.markForCheck();
    })).subscribe({
      next: () => this.success = true,
      error: (requestError: HttpErrorResponse) => {
        this.error = requestError.error?.error || 'Não foi possível alterar a palavra-passe.';
      }
    });
  }
}

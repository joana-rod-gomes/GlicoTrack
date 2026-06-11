import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { evaluatePasswordPolicy } from '../../../shared/utils/password-policy';

@Component({
  selector: 'app-medico-alterar-password',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './medico-alterar-password.component.html',
  styleUrl: './medico-alterar-password.component.css'
})
export class MedicoAlterarPasswordComponent {
  private readonly auth = inject(AuthService);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly route = inject(ActivatedRoute);
  currentPassword = '';
  newPassword = '';
  confirmPassword = '';
  saving = false;
  success = '';
  error = '';

  get perfilLink(): unknown[] {
    const pacienteId = this.route.snapshot.paramMap.get('id');
    return pacienteId ? ['/medico/pacientes', pacienteId, 'perfil'] : ['/medico/perfil'];
  }

  private get passwordPolicy() {
    return evaluatePasswordPolicy(this.newPassword);
  }

  get hasLetter(): boolean {
    return this.passwordPolicy.hasLetter;
  }

  get hasNumber(): boolean {
    return this.passwordPolicy.hasNumber;
  }

  get hasSpecialCharacter(): boolean {
    return this.passwordPolicy.hasSpecialCharacter;
  }

  get passwordIsStrong(): boolean {
    return this.passwordPolicy.valid;
  }

  get formIsValid(): boolean {
    return Boolean(
      this.currentPassword
      && this.passwordIsStrong
      && this.newPassword !== this.currentPassword
      && this.confirmPassword === this.newPassword
    );
  }

  submit(): void {
    const validationError = this.getValidationError();

    if (validationError) {
      this.error = validationError;
      return;
    }

    this.saving = true;
    this.error = '';
    this.success = '';
    this.auth.changePassword(this.currentPassword, this.newPassword).pipe(finalize(() => {
      this.saving = false;
      this.changeDetector.markForCheck();
    })).subscribe({
      next: (response) => {
        this.success = response.message;
        this.currentPassword = '';
        this.newPassword = '';
        this.confirmPassword = '';
      },
      error: (requestError: HttpErrorResponse) => {
        this.error = requestError.error?.error || 'Não foi possível alterar a palavra-passe.';
      }
    });
  }

  private getValidationError(): string {
    if (!this.currentPassword) return 'Introduza a palavra-passe atual.';
    if (this.newPassword.length < 8) return 'A nova palavra-passe deve ter pelo menos 8 caracteres.';
    if (!this.hasLetter || !this.hasNumber || !this.hasSpecialCharacter) {
      return 'A nova palavra-passe deve incluir letras, números e caracteres especiais.';
    }
    if (this.newPassword === this.currentPassword) {
      return 'A nova palavra-passe deve ser diferente da palavra-passe atual.';
    }
    if (this.confirmPassword !== this.newPassword) return 'As palavras-passe não coincidem.';
    return '';
  }
}

import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { MedicoPerfilService } from '../../../core/services/medico-perfil.service';
import { AlterarPasswordPayload } from '../../../shared/models/medico-perfil.model';

@Component({ selector: 'app-medico-alterar-password', imports: [CommonModule, FormsModule, RouterLink], templateUrl: './medico-alterar-password.component.html', styleUrl: './medico-alterar-password.component.css' })
export class MedicoAlterarPasswordComponent {
  private readonly service = inject(MedicoPerfilService);
  private readonly router = inject(Router);
  private readonly changeDetector = inject(ChangeDetectorRef);
  modelo: AlterarPasswordPayload = { passwordAtual: '', novaPassword: '', confirmarPassword: '' };
  saving = false; mostrarPasswords = false; error = '';

  get valido(): boolean {
    return Boolean(this.modelo.passwordAtual && this.modelo.novaPassword.length >= 6 && this.modelo.novaPassword === this.modelo.confirmarPassword);
  }

  guardar(): void {
    if (!this.valido) { this.error = 'Confirme as passwords e use pelo menos 6 caracteres na nova password.'; return; }
    this.saving = true; this.error = '';
    this.service.alterarPassword(this.modelo).pipe(finalize(() => { this.saving = false; this.modelo = { passwordAtual: '', novaPassword: '', confirmarPassword: '' }; this.changeDetector.markForCheck(); })).subscribe({
      next: () => this.router.navigate(['/medico/perfil']),
      error: (requestError: HttpErrorResponse) => this.error = requestError.error?.error || 'Não foi possível alterar a password.'
    });
  }
}

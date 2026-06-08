import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { MedicoPerfilService } from '../../../core/services/medico-perfil.service';
import { PerfilMedico } from '../../../shared/models/medico-perfil.model';

@Component({ selector: 'app-medico-alterar-password', imports: [CommonModule, RouterLink], templateUrl: './medico-alterar-password.component.html', styleUrl: './medico-alterar-password.component.css' })
export class MedicoAlterarPasswordComponent implements OnInit {
  private readonly service = inject(MedicoPerfilService);
  private readonly changeDetector = inject(ChangeDetectorRef);
  perfil: PerfilMedico | null = null;
  loading = true;
  sending = false;
  error = '';
  message = '';

  ngOnInit(): void {
    this.service.getPerfil().pipe(finalize(() => {
      this.loading = false;
      this.changeDetector.markForCheck();
    })).subscribe({
      next: (perfil) => this.perfil = perfil,
      error: () => this.error = 'Não foi possível carregar os dados do perfil.'
    });
  }

  enviarLink(): void {
    this.sending = true;
    this.error = '';
    this.message = '';
    this.service.enviarLinkAlteracaoPassword().pipe(finalize(() => {
      this.sending = false;
      this.changeDetector.markForCheck();
    })).subscribe({
      next: (response) => this.message = response.message,
      error: () => this.error = 'Não foi possível enviar o link de alteração de palavra-passe. Tente novamente.'
    });
  }
}

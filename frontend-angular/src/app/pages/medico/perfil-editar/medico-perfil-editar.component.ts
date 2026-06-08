import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { MedicoPerfilService } from '../../../core/services/medico-perfil.service';
import { AtualizarPerfilMedicoPayload } from '../../../shared/models/medico-perfil.model';

@Component({ selector: 'app-medico-perfil-editar', imports: [CommonModule, FormsModule, RouterLink], templateUrl: './medico-perfil-editar.component.html', styleUrl: './medico-perfil-editar.component.css' })
export class MedicoPerfilEditarComponent implements OnInit {
  private readonly service = inject(MedicoPerfilService);
  private readonly router = inject(Router);
  private readonly changeDetector = inject(ChangeDetectorRef);
  modelo: AtualizarPerfilMedicoPayload = { nome: '', email: '', numeroCedulaProfissional: '' };
  loading = true; saving = false; error = '';

  ngOnInit(): void {
    this.service.getPerfil().pipe(finalize(() => { this.loading = false; this.changeDetector.markForCheck(); })).subscribe({
      next: (perfil) => this.modelo = { nome: perfil.nome, email: perfil.email, numeroCedulaProfissional: perfil.numeroCedulaProfissional },
      error: () => this.error = 'Não foi possível carregar os dados do perfil.'
    });
  }

  guardar(): void {
    if (!this.modelo.nome.trim() || !this.modelo.email.trim() || !this.modelo.numeroCedulaProfissional.trim()) { this.error = 'Preencha todos os campos obrigatórios.'; return; }
    this.saving = true; this.error = '';
    this.service.atualizarPerfil(this.modelo).pipe(finalize(() => { this.saving = false; this.changeDetector.markForCheck(); })).subscribe({
      next: () => this.router.navigate(['/medico/perfil']),
      error: (requestError: HttpErrorResponse) => this.error = requestError.error?.error || 'Não foi possível atualizar o perfil.'
    });
  }
}

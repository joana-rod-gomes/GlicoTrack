import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { MedicoPerfilService } from '../../../core/services/medico-perfil.service';
import { PerfilMedico } from '../../../shared/models/medico-perfil.model';

@Component({
  selector: 'app-medico-perfil',
  imports: [CommonModule, RouterLink],
  templateUrl: './medico-perfil.component.html',
  styleUrl: './medico-perfil.component.css'
})
export class MedicoPerfilComponent implements OnInit {
  private readonly service = inject(MedicoPerfilService);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly route = inject(ActivatedRoute);
  perfil: PerfilMedico | null = null;
  loading = true;
  error = '';

  get alterarPasswordLink(): unknown[] {
    const pacienteId = this.route.snapshot.paramMap.get('id');
    return pacienteId ? ['/medico/pacientes', pacienteId, 'perfil', 'alterar-password'] : ['/medico/perfil/alterar-password'];
  }

  ngOnInit(): void {
    this.service.getPerfil().pipe(finalize(() => {
      this.loading = false;
      this.changeDetector.markForCheck();
    })).subscribe({
      next: (perfil) => this.perfil = perfil,
      error: () => this.error = 'Não foi possível carregar os dados do perfil.'
    });
  }

}

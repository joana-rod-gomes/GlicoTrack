import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PacienteService } from '../../../core/services/paciente.service';

@Component({
  selector: 'app-atividades',
  imports: [CommonModule, RouterLink],
  templateUrl: './atividades.html',
  styleUrl: './atividades.css'
})
export class Atividades implements OnInit {
  private readonly pacienteService = inject(PacienteService);
  private readonly cdr = inject(ChangeDetectorRef);
  atividades: any[] = [];
  loading = true;
  error = '';

  ngOnInit(): void {
    this.carregarAtividades();
  }

  carregarAtividades(): void {
  this.loading = true;

  this.pacienteService.getAtividades().subscribe({
    next: (data) => {
      this.atividades = data;
      this.loading = false;
      this.cdr.detectChanges();
    },
    error: () => {
      this.error = 'Erro ao carregar atividades físicas.';
      this.loading = false;
      this.cdr.detectChanges();
    }
  });
}

  apagarAtividade(id: string): void {
    if (!confirm('Tem a certeza que deseja apagar esta atividade?')) return;

    this.pacienteService.apagarAtividade(id).subscribe({
      next: () => this.carregarAtividades(),
      error: () => this.error = 'Erro ao apagar atividade física.'
    });
  }

  get totalAtividades(): number {
    return this.atividades.length;
  }

  get totalMinutos(): number {
    return this.atividades.reduce((total, a) => total + (a.duracaoMinutos || 0), 0);
  }

  get totalCalorias(): number {
    return this.atividades.reduce((total, a) => total + (a.caloriasEstimadas || 0), 0);
  }
}
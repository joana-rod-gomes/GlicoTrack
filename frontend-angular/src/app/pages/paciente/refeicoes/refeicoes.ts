import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PacienteService } from '../../../core/services/paciente.service';

@Component({
  selector: 'app-refeicoes',
  imports: [CommonModule, RouterLink],
  templateUrl: './refeicoes.html',
  styleUrl: './refeicoes.css'
})
export class Refeicoes implements OnInit {
  private readonly pacienteService = inject(PacienteService);
  private readonly cdr = inject(ChangeDetectorRef);
  refeicoes: any[] = [];
  loading = true;
  error = '';

  ngOnInit(): void {
    this.carregarRefeicoes();
  }

  carregarRefeicoes(): void {
    this.loading = true;

    this.pacienteService.getRefeicoes().subscribe({
      next: (data) => {
      this.refeicoes = data;
      this.loading = false;
      this.cdr.detectChanges();
    },
    error: () => {
      this.error = 'Erro ao carregar refeições.';
      this.loading = false;
      this.cdr.detectChanges();
    }
    });
  }

  apagarRefeicao(id: string): void {
    if (!confirm('Tem a certeza que deseja apagar esta refeição?')) {
      return;
    }

    this.pacienteService.apagarRefeicao(id).subscribe({
      next: () => {
        this.carregarRefeicoes();
      },
      error: () => {
        this.error = 'Erro ao apagar refeição.';
      }
    });
  }

  get totalCalorias(): number {
    return this.refeicoes.reduce((total, r) => total + (r.totalCalorias || 0), 0);
  }

  get totalAcucares(): number {
    return this.refeicoes.reduce((total, r) => total + (r.totalAcucares || 0), 0);
  }

  get totalHidratos(): number {
    return this.refeicoes.reduce((total, r) => total + (r.totalHidratosCarbono || 0), 0);
  }
}
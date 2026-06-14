import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PacienteService } from '../../../core/services/paciente.service';

@Component({
  selector: 'app-refeicoes',
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './refeicoes.html',
  styleUrl: './refeicoes.css'
})
export class Refeicoes implements OnInit {
  private readonly pacienteService = inject(PacienteService);
  private readonly cdr = inject(ChangeDetectorRef);
  refeicoes: any[] = [];
  loading = true;
  error = '';
  tipoFiltro = '';
  dataFiltro = '';
  paginaAtual = 1;
  itensPorPagina = 10;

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

get refeicoesFiltradas(): any[] {
  return this.refeicoes.filter((refeicao) => {
    const tipo = String(refeicao.tipoRefeicao || '').toLowerCase();

    const tipoMatch =
      !this.tipoFiltro ||
      tipo === this.tipoFiltro.toLowerCase();

    const data = refeicao.dataHora
      ? new Date(refeicao.dataHora).toISOString().slice(0, 10)
      : '';

    const dataMatch =
      !this.dataFiltro ||
      data === this.dataFiltro;

    return tipoMatch && dataMatch;
  });
}

get refeicoesPaginadas(): any[] {
  const inicio = (this.paginaAtual - 1) * this.itensPorPagina;
  const fim = inicio + this.itensPorPagina;

  return this.refeicoesFiltradas.slice(inicio, fim);
}

get totalPaginas(): number {
  return Math.ceil(this.refeicoesFiltradas.length / this.itensPorPagina) || 1;
}
paginaAnterior(): void {
  if (this.paginaAtual > 1) {
    this.paginaAtual--;
  }
}

proximaPagina(): void {
  if (this.paginaAtual < this.totalPaginas) {
    this.paginaAtual++;
  }
}
}
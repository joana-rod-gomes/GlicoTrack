import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PacienteService } from '../../../core/services/paciente.service';

@Component({
  selector: 'app-atividades',
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './atividades.html',
  styleUrl: './atividades.css'
})
export class Atividades implements OnInit {
  private readonly pacienteService = inject(PacienteService);
  private readonly cdr = inject(ChangeDetectorRef);
  atividades: any[] = [];
  loading = true;
  error = '';
  paginaAtual = 1;
  itensPorPagina = 10;
  intensidadeFiltro = '';
  dataFiltro = '';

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

get atividadesFiltradas(): any[] {
  return this.atividades.filter((atividade) => {
    const intensidade = String(atividade.intensidade || '').toLowerCase();

    const intensidadeMatch =
      !this.intensidadeFiltro ||
      intensidade === this.intensidadeFiltro.toLowerCase();

    const data = atividade.dataHora
      ? new Date(atividade.dataHora).toISOString().slice(0, 10)
      : '';

    const dataMatch =
      !this.dataFiltro ||
      data === this.dataFiltro;

    return intensidadeMatch && dataMatch;
  });
}

get atividadesPaginadas(): any[] {
  const inicio = (this.paginaAtual - 1) * this.itensPorPagina;
  const fim = inicio + this.itensPorPagina;

  return this.atividadesFiltradas.slice(inicio, fim);
}

get totalPaginas(): number {
  return Math.ceil(this.atividadesFiltradas.length / this.itensPorPagina) || 1;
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
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PacienteService } from '../../../core/services/paciente.service';

@Component({
  selector: 'app-insulina',
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './insulina.html',
  styleUrl: './insulina.css'
})
export class Insulina implements OnInit {
  private readonly pacienteService = inject(PacienteService);
  private readonly cdr = inject(ChangeDetectorRef);

  registos: any[] = [];
  loading = true;
  error = '';
  paginaAtual = 1;
  itensPorPagina = 10;
  tipoFiltro = '';
  dataFiltro = '';  

  ngOnInit(): void {
    this.carregarInsulina();
  }

  carregarInsulina(): void {
  this.loading = true;

  this.pacienteService.getInsulina().subscribe({
    next: (data) => {
      this.registos = data;
      this.loading = false;
      this.cdr.detectChanges();
    },
    error: () => {
      this.error = 'Erro ao carregar registos de insulina.';
      this.loading = false;
      this.cdr.detectChanges();
    }
  });
}

  apagarInsulina(id: string): void {
    if (!confirm('Tem a certeza que deseja apagar este registo?')) return;

    this.pacienteService.apagarInsulina(id).subscribe({
      next: () => {
        this.carregarInsulina();
      },
      error: () => {
        this.error = 'Erro ao apagar registo de insulina.';
      }
    });
  }

  get registosHoje(): number {
    const hoje = new Date().toISOString().slice(0, 10);

    return this.registos.filter((r) =>
      r.dataHora?.slice(0, 10) === hoje
    ).length;
  }

  get ultimaDose(): string {
    if (this.registos.length === 0) return '—';

    const ultimo = [...this.registos].sort(
      (a, b) => new Date(b.dataHora).getTime() - new Date(a.dataHora).getTime()
    )[0];

    return `${ultimo.dose} ${ultimo.unidade || 'UI'}`;
  }

  get ultimoRegisto(): string {
    if (this.registos.length === 0) return '—';

    const ultimo = [...this.registos].sort(
      (a, b) => new Date(b.dataHora).getTime() - new Date(a.dataHora).getTime()
    )[0];

    return new Date(ultimo.dataHora).toLocaleDateString('pt-PT');
  }

  get associadasARefeicao(): number {
    return this.registos.filter((r) => r.associadaARefeicao).length;
  }
  get registosFiltrados(): any[] {
  return this.registos.filter((item) => {
    const tipo = String(item.tipoInsulina || '').toLowerCase();

    const tipoMatch =
      !this.tipoFiltro ||
      tipo.includes(this.tipoFiltro.toLowerCase());

    const data = item.dataHora
      ? new Date(item.dataHora).toISOString().slice(0, 10)
      : '';

    const dataMatch =
      !this.dataFiltro ||
      data === this.dataFiltro;

    return tipoMatch && dataMatch;
  });
}

get registosPaginados(): any[] {
  const inicio = (this.paginaAtual - 1) * this.itensPorPagina;
  const fim = inicio + this.itensPorPagina;

  return this.registosFiltrados.slice(inicio, fim);
}

get totalPaginas(): number {
  return Math.ceil(this.registosFiltrados.length / this.itensPorPagina) || 1;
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
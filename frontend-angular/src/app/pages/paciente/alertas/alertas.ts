import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { PacienteService } from '../../../core/services/paciente.service';
import { RouterLink } from '@angular/router';
import { formatarTipoAlerta } from '../../../shared/utils/alerta-apresentacao';

@Component({
  selector: 'app-alertas',
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './alertas.html',
  styleUrl: './alertas.css'
})
export class Alertas implements OnInit {
  private readonly pacienteService = inject(PacienteService);
  private readonly cdr = inject(ChangeDetectorRef);

  alertas: any[] = [];
  loading = true;
  error = '';
  paginaAtual = 1;
  itensPorPagina = 10;
  tipoFiltro = '';
  estadoFiltro = '';
  dataFiltro = '';

  ngOnInit(): void {
    this.carregarAlertas();
  }

  carregarAlertas(): void {
  this.loading = true;

  this.pacienteService.getAlertas().subscribe({
    next: (data) => {
      this.alertas = data;
      this.loading = false;
      this.cdr.detectChanges();
    },
    error: () => {
      this.error = 'Erro ao carregar alertas.';
      this.loading = false;
      this.cdr.detectChanges();
    }
  });
}

  marcarVisualizado(id: string): void {
    this.pacienteService.marcarAlertaVisualizado(id).subscribe({
      next: () => this.carregarAlertas(),
      error: () => this.error = 'Erro ao atualizar alerta.'
    });
  }

  gravidadeClass(gravidade: string): string {
    if (gravidade === 'alta') return 'badge-alta';
    if (gravidade === 'media') return 'badge-media';
    return 'badge-baixa';
  }

  estadoTexto(visualizado: boolean): string {
    return visualizado ? 'Visualizado' : 'Pendente';
  }

  get alertasFiltrados(): any[] {
  return this.alertas.filter((alerta) => {
    const tipoMatch =
      !this.tipoFiltro ||
      alerta.tipoAlerta === this.tipoFiltro;

    const estadoMatch =
      !this.estadoFiltro ||
      (this.estadoFiltro === 'visualizado'
        ? alerta.visualizado === true
        : alerta.visualizado !== true);

    const data = alerta.dataHora
      ? new Date(alerta.dataHora).toISOString().slice(0, 10)
      : '';

    const dataMatch =
      !this.dataFiltro ||
      data === this.dataFiltro;

    return tipoMatch && estadoMatch && dataMatch;
  });
}

get alertasPaginados(): any[] {
  const inicio = (this.paginaAtual - 1) * this.itensPorPagina;
  const fim = inicio + this.itensPorPagina;

  return this.alertasFiltrados.slice(inicio, fim);
}

get totalPaginas(): number {
  return Math.ceil(this.alertasFiltrados.length / this.itensPorPagina) || 1;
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

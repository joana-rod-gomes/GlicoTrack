import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SecurityLogService } from '../../../core/services/security-log.service';

@Component({
  selector: 'app-logs',
  imports: [CommonModule, FormsModule],
  templateUrl: './logs.html',
  styleUrl: './logs.css',
})
export class Logs implements OnInit {
  private readonly logsService = inject(SecurityLogService);
  private readonly cdr = inject(ChangeDetectorRef);

  logs: any[] = [];
  loading = true;
  error = '';

  paginaAtual = 1;
  itensPorPagina = 10;
  tipoFiltro = '';
  emailFiltro = '';
  textoFiltro = '';

  ngOnInit(): void {
    this.logsService.list().subscribe({
      next: (logs) => {
        this.logs = logs;
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.error = 'Erro ao carregar logs.';
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }
  get logsFiltrados() {
  return this.logs.filter((log) => {
    const tipoMatch = !this.tipoFiltro || log.tipo === this.tipoFiltro;

    const emailMatch =
      !this.emailFiltro ||
      String(log.email || '').toLowerCase().includes(this.emailFiltro.toLowerCase());

    const textoMatch =
      !this.textoFiltro ||
      String(log.descricao || '').toLowerCase().includes(this.textoFiltro.toLowerCase());

    return tipoMatch && emailMatch && textoMatch;
  });
}

get logsPaginados() {
  const inicio = (this.paginaAtual - 1) * this.itensPorPagina;
  const fim = inicio + this.itensPorPagina;

  return this.logsFiltrados.slice(inicio, fim);
}

get totalPaginas() {
  return Math.ceil(this.logsFiltrados.length / this.itensPorPagina) || 1;
}

limparFiltros() {
  this.tipoFiltro = '';
  this.emailFiltro = '';
  this.textoFiltro = '';
  this.paginaAtual = 1;
}

paginaAnterior() {
  if (this.paginaAtual > 1) {
    this.paginaAtual--;
  }
}

proximaPagina() {
  if (this.paginaAtual < this.totalPaginas) {
    this.paginaAtual++;
  }
}
}

import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PacienteService } from '../../../core/services/paciente.service';
import { ChangeDetectorRef } from '@angular/core';


@Component({
  selector: 'app-planos-refeicoes',
  imports: [CommonModule, RouterLink],
  templateUrl: './planos-refeicoes.html',
  styleUrl: './planos-refeicoes.css'
})
export class PlanosRefeicoes implements OnInit {
  private readonly pacienteService = inject(PacienteService);
  private readonly cdr = inject(ChangeDetectorRef);

  planos: any[] = [];
  loading = true;
  error = '';

  paginaAtual = 1;
  itensPorPagina = 10;

  ngOnInit(): void {
    this.carregarPlanos();
  }

  carregarPlanos(): void {
  console.log('A pedir planos...');

  this.loading = true;
  this.error = '';

  this.pacienteService.getPlanosRefeicoes().subscribe({
    next: (data) => {
      console.log('PLANOS RECEBIDOS:', data);

      this.planos = Array.isArray(data) ? data : [];
      this.loading = false;

      this.cdr.detectChanges();
    },

    error: (error) => {
      console.error('ERRO PLANOS:', error);

      this.error = 'Erro ao carregar planos de refeições.';
      this.loading = false;

      this.cdr.detectChanges();
    }
    
  });
  
}

  get planosPaginados(): any[] {
    const inicio = (this.paginaAtual - 1) * this.itensPorPagina;
    const fim = inicio + this.itensPorPagina;

    return this.planos.slice(inicio, fim);
  }

  get totalPaginas(): number {
    return Math.ceil(this.planos.length / this.itensPorPagina) || 1;
  }

  paginaAnterior(): void {
    if (this.paginaAtual > 1) this.paginaAtual--;
  }

  proximaPagina(): void {
    if (this.paginaAtual < this.totalPaginas) this.paginaAtual++;
  }

  estadoTexto(estado: string): string {
    if (estado === 'ativo') return 'Ativo';
    if (estado === 'finalizado') return 'Finalizado';
    if (estado === 'suspenso') return 'Suspenso';
    if (estado === 'por_iniciar') return 'Por iniciar';
    return estado || '—';
  }
  get planoAtivo(): any {
  return this.planos.find((plano) => plano.estado === 'ativo') || null;
}
  
}
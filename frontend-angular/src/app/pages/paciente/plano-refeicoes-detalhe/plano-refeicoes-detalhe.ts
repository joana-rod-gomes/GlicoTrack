import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { PacienteService } from '../../../core/services/paciente.service';

@Component({
  selector: 'app-paciente-plano-refeicoes-detalhe',
  imports: [CommonModule, RouterLink],
  templateUrl: './plano-refeicoes-detalhe.html',
  styleUrl: './plano-refeicoes-detalhe.css'
})
export class PacientePlanoRefeicoesDetalhe implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly pacienteService = inject(PacienteService);
  private readonly cdr = inject(ChangeDetectorRef);

  plano: any = null;
  loading = true;
  error = '';

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id') || '';

    this.pacienteService.getPlanoRefeicoesById(id).pipe(
      finalize(() => {
        this.loading = false;
        this.cdr.detectChanges();
      })
    ).subscribe({
      next: (plano) => {
        this.plano = plano;
      },
      error: () => {
        this.error = 'Não foi possível carregar o plano de refeições.';
      }
    });
  }

  diaLabel(dia: string): string {
    return ({
      segunda: 'Segunda-feira',
      terca: 'Terça-feira',
      quarta: 'Quarta-feira',
      quinta: 'Quinta-feira',
      sexta: 'Sexta-feira',
      sabado: 'Sábado',
      domingo: 'Domingo'
    } as Record<string, string>)[dia] || dia;
  }

  estadoTexto(estado: string): string {
    if (estado === 'ativo') return 'Ativo';
    if (estado === 'finalizado') return 'Finalizado';
    if (estado === 'suspenso') return 'Suspenso';
    if (estado === 'por_iniciar') return 'Por iniciar';
    return estado || '—';
  }

  get mediaCaloriasDiaria(): number | null {
    if (!this.plano) return null;

    const dias = this.plano.dias || [];

    if (!dias.length) return null;

    const totais = dias
      .map((dia: any) => Number(dia.totaisDia?.calorias) || 0)
      .filter((valor: number) => valor > 0);

    if (!totais.length) return null;

    return Math.round(totais.reduce((a: number, b: number) => a + b, 0) / totais.length);
  }
}
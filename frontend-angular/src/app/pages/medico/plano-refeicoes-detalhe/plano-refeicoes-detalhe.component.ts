import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { MedicoService } from '../../../core/services/medico.service';
import { PlanoRefeicoesDetalhe, RefeicaoPlanoRefeicoes } from '../../../shared/models/medico-planos-refeicoes.model';
import { classeEstadoPlano } from '../../../shared/utils/plano-estado.util';

@Component({
  selector: 'app-plano-refeicoes-detalhe',
  imports: [CommonModule, RouterLink],
  templateUrl: './plano-refeicoes-detalhe.component.html',
  styleUrl: './plano-refeicoes-detalhe.component.css'
})
export class PlanoRefeicoesDetalheComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly service = inject(MedicoService);
  private readonly changeDetector = inject(ChangeDetectorRef);
  plano: PlanoRefeicoesDetalhe | null = null;
  loading = true;
  error = '';
  message = '';
  actionLoading = false;
  pacienteIdContexto = '';

  classeEstado(estado: string): string {
    return classeEstadoPlano(estado);
  }

  diaLabel(dia: string): string {
    return ({ segunda: 'Segunda-feira', terca: 'Terça-feira', quarta: 'Quarta-feira', quinta: 'Quinta-feira', sexta: 'Sexta-feira', sabado: 'Sábado', domingo: 'Domingo' } as Record<string, string>)[dia] || dia;
  }

  get mediaCaloriasDiaria(): number | null {
    return this.getMediaCaloriasPlano(this.plano);
  }

  getMediaCaloriasPlano(plano: PlanoRefeicoesDetalhe | null): number | null {
    if (!plano) return null;

    const caloriasRefeicao = (refeicao: RefeicaoPlanoRefeicoes): number => {
      const totalRefeicao = Number(refeicao.totais?.calorias);
      if (Number.isFinite(totalRefeicao) && totalRefeicao > 0) return totalRefeicao;

      return (refeicao.itens || []).reduce((total, item) => {
        const calorias = Number(item.calorias);
        return total + (Number.isFinite(calorias) && calorias > 0 ? calorias : 0);
      }, 0);
    };

    const totaisDias = (plano.dias || [])
      .map((dia) => {
        const totalDia = Number(dia.totaisDia?.calorias);
        if (Number.isFinite(totalDia) && totalDia > 0) return totalDia;

        const totalRefeicoes = (dia.refeicoes || []).reduce(
          (total, refeicao) => total + caloriasRefeicao(refeicao),
          0
        );
        return totalRefeicoes > 0 ? totalRefeicoes : null;
      })
      .filter((total): total is number => total !== null);

    if (totaisDias.length > 0) {
      return Math.round(totaisDias.reduce((total, calorias) => total + calorias, 0) / totaisDias.length);
    }

    const totalPlanoAntigo = (plano.refeicoes || []).reduce(
      (total, refeicao) => total + caloriasRefeicao(refeicao),
      0
    );
    if (totalPlanoAntigo > 0) return Math.round(totalPlanoAntigo);

    const fallback = [plano.mediaCaloriasDiaria, plano.totais?.calorias, plano.totalCalorias]
      .map((valor) => Number(valor))
      .find((valor) => Number.isFinite(valor) && valor > 0);
    return fallback === undefined ? null : Math.round(fallback);
  }

  ngOnInit(): void {
    this.pacienteIdContexto = this.route.snapshot.paramMap.get('id') || '';
    const id = this.route.snapshot.paramMap.get('planoId') || '';
    this.service.getPlanoRefeicoesById(id).pipe(finalize(() => {
      this.loading = false;
      this.changeDetector.markForCheck();
    })).subscribe({
      next: (plano) => {
        this.plano = plano;
        this.pacienteIdContexto ||= plano.pacienteId;
      },
      error: () => this.error = 'Não foi possível carregar o plano de refeições.'
    });
  }

  exportar(): void {
    if (!this.plano) return;
    this.service.exportarPlanoPorIdXML(this.plano.id).subscribe({
      next: (xml) => {
        const url = URL.createObjectURL(new Blob([xml], { type: 'application/xml' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = `plano-refeicoes-${this.plano?.id}.xml`;
        link.click();
        URL.revokeObjectURL(url);
        this.message = 'Exportação XML preparada.';
        this.changeDetector.markForCheck();
      },
      error: () => this.message = 'Não foi possível exportar o plano.'
    });
  }

  alterarSuspensao(): void {
    if (!this.plano || this.actionLoading) return;
    const reativar = this.plano.estado === 'suspenso';
    const confirmacao = reativar
      ? 'Pretende reativar este plano alimentar?'
      : 'Tem a certeza que pretende suspender este plano alimentar?';
    if (!window.confirm(confirmacao)) return;

    this.actionLoading = true;
    this.message = '';
    const pedido = reativar
      ? this.service.reativarPlanoRefeicoes(this.plano.id)
      : this.service.suspenderPlanoRefeicoes(this.plano.id);
    pedido.pipe(finalize(() => {
      this.actionLoading = false;
      this.changeDetector.markForCheck();
    })).subscribe({
      next: (plano) => {
        this.plano = plano;
        this.message = reativar ? 'Plano reativado com sucesso.' : 'Plano suspenso com sucesso.';
      },
      error: () => this.message = reativar
        ? 'Não foi possível reativar o plano.'
        : 'Não foi possível suspender o plano.'
    });
  }
}

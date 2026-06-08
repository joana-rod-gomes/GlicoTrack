import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { MedicoService } from '../../../core/services/medico.service';
import { PlanoRefeicoesDetalhe } from '../../../shared/models/medico-planos-refeicoes.model';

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

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('planoId') || '';
    this.service.getPlanoRefeicoesById(id).pipe(finalize(() => {
      this.loading = false;
      this.changeDetector.markForCheck();
    })).subscribe({
      next: (plano) => this.plano = plano,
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
}

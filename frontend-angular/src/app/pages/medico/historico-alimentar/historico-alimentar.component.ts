import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { MedicoService } from '../../../core/services/medico.service';
import { HistoricoAlimentarDia } from '../../../shared/models/historico-alimentar.model';

@Component({
  selector: 'app-historico-alimentar',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './historico-alimentar.component.html',
  styleUrl: './historico-alimentar.component.css'
})
export class HistoricoAlimentarComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly service = inject(MedicoService);
  private readonly changeDetector = inject(ChangeDetectorRef);
  pacienteId = '';
  dataSelecionada = this.dataHoje();
  historico: HistoricoAlimentarDia | null = null;
  loading = true;
  error = '';

  ngOnInit(): void {
    this.pacienteId = this.route.snapshot.paramMap.get('id') || '';
    this.carregar();
  }

  carregar(): void {
    if (!this.pacienteId || !this.dataSelecionada) return;
    this.loading = true;
    this.error = '';
    this.service.getHistoricoAlimentar(this.pacienteId, this.dataSelecionada).pipe(finalize(() => {
      this.loading = false;
      this.changeDetector.markForCheck();
    })).subscribe({
      next: (historico) => this.historico = historico,
      error: () => this.error = 'Não foi possível carregar o histórico alimentar.'
    });
  }

  mudarDia(dias: number): void {
    const data = new Date(`${this.dataSelecionada}T12:00:00`);
    data.setDate(data.getDate() + dias);
    this.dataSelecionada = this.formatarDataInput(data);
    this.carregar();
  }

  irHoje(): void {
    this.dataSelecionada = this.dataHoje();
    this.carregar();
  }

  percentagemMeta(valor: number, meta: number): number {
    return meta > 0 ? Math.min(100, Math.round((valor / meta) * 100)) : 0;
  }

  larguraBarra(valor: number): number {
    return Math.min(100, Math.max(0, valor || 0));
  }

  diferenca(valor: number): string {
    return `${valor > 0 ? '+' : ''}${valor.toLocaleString('pt-PT', { maximumFractionDigits: 2 })}`;
  }

  estadoLabel(): string {
    if (this.historico?.estatisticas.estadoMeta === 'abaixo') return 'Abaixo da meta';
    if (this.historico?.estatisticas.estadoMeta === 'dentro') return 'Dentro da meta';
    if (this.historico?.estatisticas.estadoMeta === 'acima') return 'Acima da meta';
    return 'Sem meta definida';
  }

  private dataHoje(): string {
    return this.formatarDataInput(new Date());
  }

  private formatarDataInput(data: Date): string {
    return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`;
  }
}

import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { PacienteService } from '../../../core/services/paciente.service';
import { formatarTipoAlerta } from '../../../shared/utils/alerta-apresentacao';

@Component({
  selector: 'app-alertas',
  imports: [CommonModule],
  templateUrl: './alertas.html',
  styleUrl: './alertas.css'
})
export class Alertas implements OnInit {
  private readonly pacienteService = inject(PacienteService);
  private readonly cdr = inject(ChangeDetectorRef);

  alertas: any[] = [];
  loading = true;
  error = '';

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

  tipoAlertaTexto(tipo: string): string {
    return formatarTipoAlerta(tipo);
  }
}

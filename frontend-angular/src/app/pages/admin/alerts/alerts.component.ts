import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { AlertService } from '../../../core/services/alert.service';
import { DiabetesAlert } from '../../../shared/models/alert.model';

@Component({
  selector: 'app-alerts',
  imports: [CommonModule],
  template: `
    <section class="page-header">
      <span>Monitorização clínica</span>
      <h1>Alertas automáticos</h1>
      <p>Alertas gerados com base nos dados registados pelo paciente.</p>
    </section>

    <div *ngIf="message" class="message" [class.error]="isError">{{ message }}</div>

    <section class="panel table-wrap">
      <table>
        <thead><tr><th>Tipo</th><th>Mensagem</th><th>Gravidade</th><th>Paciente</th><th>Data/Hora</th><th>Estado</th></tr></thead>
        <tbody>
          <tr *ngFor="let alert of alerts">
            <td><span class="badge type">{{ formatType(alert.tipoAlerta) }}</span></td>
            <td class="wide">{{ alert.mensagem }}</td>
            <td><span class="badge" [class.fail]="alert.gravidade === 'alta'">{{ alert.gravidade }}</span></td>
            <td>{{ patientLabel(alert) }}</td>
            <td>{{ alert.dataHora | date:'dd/MM/yyyy HH:mm' }}</td>
            <td><span class="badge" [class.ok]="alert.visualizado" [class.fail]="!alert.visualizado">{{ alert.visualizado ? 'Visualizado' : 'Não visualizado' }}</span></td>
          </tr>
        </tbody>
      </table>
    </section>
  `
})
export class AlertsComponent implements OnInit {
  private readonly alertService = inject(AlertService);
  private readonly cdr = inject(ChangeDetectorRef);
  alerts: DiabetesAlert[] = [];
  message = 'A carregar alertas...';
  isError = false;
  labels: Record<string, string> = {
    excesso_acucar: 'Excesso de açúcar',
    excesso_hidratos: 'Excesso de hidratos',
    limite_diario_calorias: 'Limite diário de calorias',
    limite_diario_hidratos: 'Limite diário de hidratos',
    limite_diario_proteina: 'Limite diário de proteína',
    limite_diario_gordura: 'Limite diário de gordura',
    refeicao_inadequada: 'Refeição inadequada',
    dose_insulina_nao_registada: 'Insulina não registada',
    atividade_insuficiente: 'Atividade insuficiente',
    ausencia_registos: 'Ausência de registos'
  };

  ngOnInit(): void {
    this.alertService.list().subscribe({
      next: (alerts) => {
        this.alerts = [...alerts];
        this.message = alerts.length ? '' : 'Sem alertas registados.';
        this.cdr.detectChanges();
      },
      error: () => {
        this.message = 'Não foi possível carregar alertas.';
        this.isError = true;
      }
    });
  }

  formatType(type: string): string {
    return this.labels[type] || type.replace(/_/g, ' ').replace(/^./, (letter) => letter.toUpperCase());
  }

  patientLabel(alert: DiabetesAlert): string {
    const patient = alert.pacienteId;
    const id = typeof patient === 'object' ? patient?._id || patient?.id : patient;
    return id ? `Paciente #${String(id).slice(0, 8)}...` : '-';
  }
}

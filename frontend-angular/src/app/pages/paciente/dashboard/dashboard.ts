import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { PacienteService } from '../../../core/services/paciente.service';
import { formatarTipoAlerta } from '../../../shared/utils/alerta-apresentacao';

@Component({
  selector: 'app-dashboard',
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class Dashboard implements OnInit {
  private readonly pacienteService = inject(PacienteService);
  private readonly cdr = inject(ChangeDetectorRef);

  refeicoes: any[] = [];
  insulina: any[] = [];
  atividades: any[] = [];
  alertas: any[] = [];

  loading = true;
  error = '';

  ngOnInit(): void {
    this.carregarDashboard();
  }

  carregarDashboard(): void {
    this.loading = true;

    forkJoin({
      refeicoes: this.pacienteService.getRefeicoes(),
      insulina: this.pacienteService.getInsulina(),
      atividades: this.pacienteService.getAtividades(),
      alertas: this.pacienteService.getAlertas()
    }).subscribe({
      next: (data) => {
        this.refeicoes = data.refeicoes;
        this.insulina = data.insulina;
        this.atividades = data.atividades;
        this.alertas = data.alertas;
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.error = 'Erro ao carregar dashboard.';
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  get alertasPendentes(): number {
    return this.alertas.filter(alerta => !alerta.visualizado).length;
  }

  get alertasRecentes(): any[] {
    return this.alertas
      .filter(alerta => !alerta.visualizado)
      .slice(0, 3);
  }

  get ultimaRefeicao(): any {
    return this.maisRecente(this.refeicoes);
  }

  get ultimaInsulina(): any {
    return this.maisRecente(this.insulina);
  }

  get ultimaAtividade(): any {
    return this.maisRecente(this.atividades);
  }

  maisRecente(lista: any[]): any {
    if (!lista || lista.length === 0) return null;

    return [...lista].sort(
      (a, b) => new Date(b.dataHora).getTime() - new Date(a.dataHora).getTime()
    )[0];
  }

  gravidadeClass(gravidade: string): string {
    if (gravidade === 'alta') return 'badge-alta';
    if (gravidade === 'media') return 'badge-media';
    return 'badge-baixa';
  }

  tipoAlertaTexto(tipo: string): string {
    return formatarTipoAlerta(tipo);
  }
}

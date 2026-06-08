import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { MedicoService } from '../../../core/services/medico.service';
import {
  AlertaPaciente,
  AtividadePaciente,
  GravidadeAlerta,
  InsulinaPaciente,
  MedicoPacienteDetalhes,
  RefeicaoPaciente,
  ResumoPaciente
} from '../../../shared/models/medico-paciente-detalhes.model';

type HistoricoTab = 'refeicoes' | 'insulina' | 'atividades';

@Component({
  selector: 'app-medico-paciente-detalhes',
  imports: [CommonModule, RouterLink],
  templateUrl: './medico-paciente-detalhes.component.html',
  styleUrl: './medico-paciente-detalhes.component.css'
})
export class MedicoPacienteDetalhesComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly medicoService = inject(MedicoService);
  private readonly changeDetector = inject(ChangeDetectorRef);

  paciente: MedicoPacienteDetalhes | null = null;
  resumo: ResumoPaciente = { refeicoesRegistadas: 0, administracoesInsulina: 0, atividadesFisicas: 0, alertasAtivos: 0 };
  alertas: AlertaPaciente[] = [];
  refeicoes: RefeicaoPaciente[] = [];
  insulina: InsulinaPaciente[] = [];
  atividades: AtividadePaciente[] = [];
  activeTab: HistoricoTab = 'refeicoes';
  loading = true;
  notFound = false;
  error = '';
  message = '';

  ngOnInit(): void {
    const pacienteId = this.route.snapshot.paramMap.get('id');

    if (!pacienteId) {
      this.loading = false;
      this.notFound = true;
      return;
    }

    this.load(pacienteId);
  }

  load(pacienteId: string): void {
    this.loading = true;
    this.notFound = false;
    this.error = '';

    forkJoin({
      paciente: this.medicoService.getPacienteById(pacienteId),
      resumo: this.medicoService.getResumoPaciente(pacienteId),
      alertas: this.medicoService.getAlertasPaciente(pacienteId),
      refeicoes: this.medicoService.getRefeicoesPaciente(pacienteId),
      insulina: this.medicoService.getInsulinaPaciente(pacienteId),
      atividades: this.medicoService.getAtividadesPaciente(pacienteId)
    }).pipe(
      finalize(() => {
        this.loading = false;
        this.changeDetector.markForCheck();
      })
    ).subscribe({
      next: (data) => {
        if (!data.paciente) {
          this.notFound = true;
          return;
        }

        this.paciente = data.paciente;
        this.resumo = data.resumo;
        this.alertas = data.alertas;
        this.refeicoes = data.refeicoes;
        this.insulina = data.insulina;
        this.atividades = data.atividades;
      },
      error: (requestError: HttpErrorResponse) => {
        if (requestError.status === 404) {
          this.notFound = true;
          return;
        }

        this.error = 'Não foi possível carregar os detalhes do paciente. Tente novamente.';
      }
    });
  }

  idade(dataNascimento?: string): string {
    if (!dataNascimento) return 'Não disponível';

    const nascimento = new Date(dataNascimento);
    const hoje = new Date();
    let idade = hoje.getFullYear() - nascimento.getFullYear();
    const aindaNaoFezAnos = hoje.getMonth() < nascimento.getMonth()
      || (hoje.getMonth() === nascimento.getMonth() && hoje.getDate() < nascimento.getDate());

    if (aindaNaoFezAnos) idade--;
    return `${idade} anos`;
  }

  gravidadeClass(gravidade: GravidadeAlerta): string {
    if (gravidade === 'Crítico') return 'severity-critical';
    if (gravidade === 'Moderado') return 'severity-moderate';
    return 'severity-low';
  }

  avaliacaoClass(avaliacao: RefeicaoPaciente['avaliacao']): string {
    if (avaliacao === 'Não adequada') return 'fail';
    if (avaliacao === 'Adequada') return 'ok';
    return 'type';
  }

  exportarDadosXML(): void {
    if (!this.paciente) return;

    this.medicoService.exportarPacienteXML(this.paciente.id).subscribe({
      next: (xml) => {
        if (!xml) {
          this.message = 'Não foi possível preparar a exportação XML.';
          return;
        }

        const url = URL.createObjectURL(new Blob([xml], { type: 'application/xml' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = `paciente-${this.paciente?.id}.xml`;
        link.click();
        URL.revokeObjectURL(url);
        this.message = 'Exportação XML preparada com sucesso.';
        this.changeDetector.markForCheck();
      },
      error: () => {
        this.message = 'Não foi possível exportar os dados em XML.';
        this.changeDetector.markForCheck();
      }
    });
  }

  criarRecomendacaoClinica(): void {
    this.message = 'A criação de recomendações clínicas ficará disponível numa próxima versão.';
  }
}

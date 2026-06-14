import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { MedicoService } from '../../../core/services/medico.service';
import { MedicoPacienteDetalhes } from '../../../shared/models/medico-paciente-detalhes.model';
import {
  AvaliacaoPlano,
  EstadoPlano,
  ObservacaoPlano,
  PlanoRefeicoesPaciente,
  ResumoPlanoRefeicoes
} from '../../../shared/models/medico-plano-refeicoes.model';
import { classeEstadoPlano } from '../../../shared/utils/plano-estado.util';

@Component({
  selector: 'app-medico-plano-refeicoes',
  imports: [CommonModule, FormsModule],
  templateUrl: './medico-plano-refeicoes.component.html',
  styleUrl: './medico-plano-refeicoes.component.css'
})
export class MedicoPlanoRefeicoesComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly medicoService = inject(MedicoService);
  private readonly changeDetector = inject(ChangeDetectorRef);

  pacienteId = '';
  paciente: MedicoPacienteDetalhes | null = null;
  plano: PlanoRefeicoesPaciente | null = null;
  resumo: ResumoPlanoRefeicoes | null = null;
  observacoes: ObservacaoPlano[] = [];
  novaObservacao = '';
  loading = true;
  savingObservation = false;
  patientNotFound = false;
  error = '';
  message = '';

  ngOnInit(): void {
    this.pacienteId = this.route.snapshot.paramMap.get('id') || '';

    if (!this.pacienteId) {
      this.loading = false;
      this.patientNotFound = true;
      return;
    }

    this.load();
  }

  load(): void {
    this.loading = true;
    this.error = '';
    this.patientNotFound = false;

    forkJoin({
      paciente: this.medicoService.getPacienteById(this.pacienteId),
      plano: this.medicoService.getPlanoRefeicoesPaciente(this.pacienteId),
      resumo: this.medicoService.getResumoPlanoRefeicoes(this.pacienteId),
      observacoes: this.medicoService.getObservacoesPlano(this.pacienteId)
    }).pipe(
      finalize(() => {
        this.loading = false;
        this.changeDetector.markForCheck();
      })
    ).subscribe({
      next: (data) => {
        if (!data.paciente) {
          this.patientNotFound = true;
          return;
        }

        this.paciente = data.paciente;
        this.plano = data.plano;
        this.resumo = data.resumo;
        this.observacoes = data.observacoes;
      },
      error: (requestError: HttpErrorResponse) => {
        if (requestError.status === 404) {
          this.patientNotFound = true;
          return;
        }

        this.error = 'Não foi possível carregar o plano de refeições.';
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

  estadoClass(estado: EstadoPlano): string {
    return classeEstadoPlano(estado);
  }

  avaliacaoClass(avaliacao: AvaliacaoPlano): string {
    if (avaliacao === 'Adequado') return 'ok';
    if (avaliacao === 'Não adequado') return 'fail';
    if (avaliacao === 'Moderado') return 'assessment-moderate';
    return 'type';
  }

  diaLabel(dia: string): string {
    return ({ segunda: 'Segunda-feira', terca: 'Terça-feira', quarta: 'Quarta-feira', quinta: 'Quinta-feira', sexta: 'Sexta-feira', sabado: 'Sábado', domingo: 'Domingo' } as Record<string, string>)[dia] || dia;
  }

  guardarObservacao(): void {
    const texto = this.novaObservacao.trim();

    if (!texto || !this.plano) {
      this.message = 'Escreva uma observação antes de guardar.';
      return;
    }

    this.savingObservation = true;
    this.medicoService.guardarObservacaoPlano(this.pacienteId, texto).pipe(
      finalize(() => {
        this.savingObservation = false;
        this.changeDetector.markForCheck();
      })
    ).subscribe({
      next: (observacao) => {
        this.observacoes = [observacao, ...this.observacoes];
        this.novaObservacao = '';
        this.message = 'Observação clínica guardada.';
      },
      error: () => {
        this.message = 'Não foi possível guardar a observação clínica.';
      }
    });
  }

  exportarPlanoXML(): void {
    this.medicoService.exportarPlanoRefeicoesXML(this.pacienteId).subscribe({
      next: (xml) => {
        if (!xml) {
          this.message = 'Não foi possível preparar a exportação XML do plano.';
          return;
        }

        const url = URL.createObjectURL(new Blob([xml], { type: 'application/xml' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = `plano-refeicoes-${this.pacienteId}.xml`;
        link.click();
        URL.revokeObjectURL(url);
        this.message = 'Exportação XML do plano preparada com sucesso.';
        this.changeDetector.markForCheck();
      },
      error: () => {
        this.message = 'Não foi possível exportar o plano em XML.';
        this.changeDetector.markForCheck();
      }
    });
  }

  editarPlano(): void {
    this.message = 'A edição do plano ficará disponível numa próxima versão.';
  }

  criarNovoPlano(): void {
    this.message = 'A criação de um novo plano ficará disponível numa próxima versão.';
  }

  arquivarPlano(): void {
    this.message = 'O arquivo do plano ficará disponível numa próxima versão.';
  }
}

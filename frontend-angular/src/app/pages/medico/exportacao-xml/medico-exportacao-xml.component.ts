import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { MedicoExportacaoXmlService } from '../../../core/services/medico-exportacao-xml.service';
import {
  GerarXmlPayload,
  GerarXmlResponse,
  PacienteExportacao,
  TipoDadosExportacao,
  ValidarXmlResponse
} from '../../../shared/models/medico-exportacao-xml.model';
import { PacienteAutocompleteComponent } from '../../../shared/components/paciente-autocomplete/paciente-autocomplete.component';

@Component({
  selector: 'app-medico-exportacao-xml',
  imports: [CommonModule, FormsModule, PacienteAutocompleteComponent, RouterLink],
  templateUrl: './medico-exportacao-xml.component.html',
  styleUrl: './medico-exportacao-xml.component.css'
})
export class MedicoExportacaoXmlComponent implements OnInit {
  private readonly service = inject(MedicoExportacaoXmlService);
  private readonly route = inject(ActivatedRoute);
  private readonly changeDetector = inject(ChangeDetectorRef);

  pacientes: PacienteExportacao[] = [];
  payload: GerarXmlPayload = { pacienteId: '', dataInicio: '', dataFim: '', tipoDados: 'todos' };
  resultado: GerarXmlResponse | null = null;
  validacao: ValidarXmlResponse | null = null;
  loadingPacientes = true;
  generating = false;
  validating = false;
  previewVisible = false;
  error = '';
  message = '';
  pacienteIdContexto = '';

  ngOnInit(): void {
    this.pacienteIdContexto = this.route.snapshot.paramMap.get('id') || '';
    this.payload.pacienteId = this.pacienteIdContexto
      || this.route.snapshot.queryParamMap.get('pacienteId')
      || '';
    this.service.getPacientes().pipe(finalize(() => {
      this.loadingPacientes = false;
      this.changeDetector.markForCheck();
    })).subscribe({
      next: (pacientes) => this.pacientes = pacientes,
      error: () => this.error = 'Não foi possível carregar os pacientes.'
    });
  }

  get formValido(): boolean {
    return Boolean(this.payload.pacienteId && this.payload.tipoDados && !this.datasInvalidas);
  }

  selecionarPacienteId(pacienteId: string): void {
    this.payload.pacienteId = pacienteId;
    this.resultado = null;
    this.validacao = null;
  }

  get datasInvalidas(): boolean {
    return Boolean(this.payload.dataInicio && this.payload.dataFim && this.payload.dataInicio > this.payload.dataFim);
  }

  gerar(): void {
    if (!this.formValido) return;
    this.generating = true;
    this.error = '';
    this.message = '';
    this.resultado = null;
    this.validacao = null;
    this.previewVisible = false;
    this.service.gerarXml(this.payload).pipe(finalize(() => {
      this.generating = false;
      this.changeDetector.markForCheck();
    })).subscribe({
      next: (resultado) => {
        this.resultado = resultado;
        this.message = resultado.semDados
          ? 'Não existem dados para o paciente e período selecionados. Foi gerado um XML com a identificação do paciente.'
          : 'XML gerado com sucesso.';
      },
      error: () => this.error = 'Não foi possível gerar o XML.'
    });
  }

  validar(): void {
    if (!this.resultado) return;
    this.validating = true;
    this.error = '';
    this.service.validarXml(this.resultado.xml).pipe(finalize(() => {
      this.validating = false;
      this.changeDetector.markForCheck();
    })).subscribe({
      next: (validacao) => {
        this.validacao = validacao;
        this.message = validacao.valido
          ? 'O XML é válido de acordo com o XSD definido.'
          : 'O XML não é válido de acordo com o XSD.';
      },
      error: () => this.error = 'Não foi possível validar o XML.'
    });
  }

  descarregarXml(): void {
    if (!this.resultado) return;
    const nome = this.resultado.pacienteNome.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    this.download(this.resultado.xml, `glycotrack-export-paciente-${nome}-${new Date().toISOString().slice(0, 10)}.xml`, 'application/xml');
  }

  descarregarXsd(): void {
    this.service.downloadXsd().subscribe({
      next: (xsd) => this.download(xsd, 'glycotrack-export.xsd', 'application/xml'),
      error: () => this.error = 'Não foi possível descarregar o XSD.'
    });
  }

  copiarXml(): void {
    if (!this.resultado) return;
    navigator.clipboard.writeText(this.resultado.xml).then(() => {
      this.message = 'XML copiado.';
      this.changeDetector.markForCheck();
    }).catch(() => this.error = 'Não foi possível copiar o XML.');
  }

  tipoLabel(tipo: TipoDadosExportacao): string {
    return ({ todos: 'Todos', refeicoes: 'Refeições', insulina: 'Insulina', atividade: 'Atividade física', alertas: 'Alertas', planos: 'Planos de refeições' })[tipo];
  }

  get pacienteSelecionado(): PacienteExportacao | undefined {
    return this.pacientes.find((paciente) => paciente.id === this.payload.pacienteId);
  }

  periodoLabel(): string {
    if (!this.resultado) return '';
    const inicio = this.formatarData(this.resultado.dataInicio);
    const fim = this.formatarData(this.resultado.dataFim);
    if (!inicio && !fim) return 'Todo o histórico disponível';
    return `${inicio || 'Sem início'} a ${fim || 'Sem fim'}`;
  }

  alternarPreview(): void {
    this.previewVisible = !this.previewVisible;
  }

  private formatarData(value: string): string {
    if (!value) return '';
    const [ano, mes, dia] = value.slice(0, 10).split('-');
    return ano && mes && dia ? `${dia}/${mes}/${ano}` : value;
  }

  private download(content: string, filename: string, type: string): void {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }
}

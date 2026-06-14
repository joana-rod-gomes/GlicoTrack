import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, ElementRef, OnInit, ViewChild, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { finalize } from 'rxjs';
import { MedicoExportacaoXmlService } from '../../../core/services/medico-exportacao-xml.service';
import {
  GerarXmlPayload,
  GerarXmlResponse,
  ImportarFicheiroXmlError,
  ImportarFicheiroXmlResponse,
  PacienteExportacao,
  TipoDadosExportacao
} from '../../../shared/models/medico-exportacao-xml.model';
import { PacienteAutocompleteComponent } from '../../../shared/components/paciente-autocomplete/paciente-autocomplete.component';

@Component({
  selector: 'app-medico-exportacao-xml',
  imports: [CommonModule, FormsModule, PacienteAutocompleteComponent],
  templateUrl: './medico-exportacao-xml.component.html',
  styleUrl: './medico-exportacao-xml.component.css'
})
export class MedicoExportacaoXmlComponent implements OnInit {
  @ViewChild('xmlFileInput') private xmlFileInput?: ElementRef<HTMLInputElement>;

  private readonly service = inject(MedicoExportacaoXmlService);
  private readonly route = inject(ActivatedRoute);
  private readonly changeDetector = inject(ChangeDetectorRef);

  pacientes: PacienteExportacao[] = [];
  payload: GerarXmlPayload = { pacienteId: '', dataInicio: '', dataFim: '', tipoDados: 'todos' };
  resultado: GerarXmlResponse | null = null;
  loadingPacientes = true;
  generating = false;
  ficheiroXml: File | null = null;
  importacaoFicheiro: ImportarFicheiroXmlResponse | null = null;
  importingFile = false;
  fileError = '';
  fileErrors: string[] = [];
  error = '';
  validationErrors: string[] = [];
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
    this.importacaoFicheiro = null;
  }

  get datasInvalidas(): boolean {
    return Boolean(this.payload.dataInicio && this.payload.dataFim && this.payload.dataInicio > this.payload.dataFim);
  }

  gerar(): void {
    if (!this.formValido) return;
    this.generating = true;
    this.error = '';
    this.validationErrors = [];
    this.message = '';
    this.resultado = null;
    this.service.gerarXml(this.payload).pipe(finalize(() => {
      this.generating = false;
      this.changeDetector.markForCheck();
    })).subscribe({
      next: (resultado) => {
        this.resultado = resultado;
        this.message = resultado.semDados
          ? `${resultado.message} Não existem dados para o paciente e período selecionados. Foi gerado um XML com a identificação do paciente.`
          : resultado.message;
      },
      error: (response) => {
        const apiError = response.error as { message?: string; errors?: string[] } | undefined;
        this.error = apiError?.message || 'Não foi possível gerar o XML.';
        this.validationErrors = apiError?.errors || [];
      }
    });
  }

  descarregarXml(): void {
    if (!this.resultado) return;
    const nome = this.resultado.pacienteNome.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    this.download(this.resultado.xml, `glicotrack-export-paciente-${nome}-${new Date().toISOString().slice(0, 10)}.xml`, 'application/xml');
  }

  copiarXml(): void {
    if (!this.resultado) return;
    navigator.clipboard.writeText(this.resultado.xml).then(() => {
      this.message = 'XML copiado.';
      this.changeDetector.markForCheck();
    }).catch(() => this.error = 'Não foi possível copiar o XML.');
  }

  selecionarFicheiroXml(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.ficheiroXml = input.files?.[0] || null;
    this.importacaoFicheiro = null;
    this.fileError = '';
    this.fileErrors = [];

    if (this.ficheiroXml && !this.ficheiroXml.name.toLowerCase().endsWith('.xml')) {
      this.fileError = 'Selecione um ficheiro com extensão .xml.';
      this.ficheiroXml = null;
      input.value = '';
    }
  }

  importarFicheiroXml(): void {
    if (!this.ficheiroXml || !this.payload.pacienteId) return;
    this.importingFile = true;
    this.importacaoFicheiro = null;
    this.fileError = '';
    this.fileErrors = [];
    this.service.importarFicheiroXml(this.ficheiroXml, this.payload.pacienteId).pipe(finalize(() => {
      this.importingFile = false;
      this.changeDetector.markForCheck();
    })).subscribe({
      next: (resultado) => this.importacaoFicheiro = resultado,
      error: (response) => {
        const error = response.error as ImportarFicheiroXmlError | undefined;
        this.fileError = error?.mensagem || 'Não foi possível importar os dados.';
        this.fileErrors = error?.erros || [];
      }
    });
  }

  limparImportacaoXml(): void {
    this.ficheiroXml = null;
    this.importacaoFicheiro = null;
    this.importingFile = false;
    this.fileError = '';
    this.fileErrors = [];
    if (this.xmlFileInput) this.xmlFileInput.nativeElement.value = '';
  }

  get totalImportados(): number {
    const resumo = this.importacaoFicheiro?.resumo;
    return resumo
      ? resumo.refeicoesImportadas + resumo.administracoesInsulinaImportadas + resumo.atividadesImportadas
      : 0;
  }

  get temDuplicadosImportacao(): boolean {
    return Boolean(this.importacaoFicheiro?.resumo.duplicadosIgnorados);
  }

  get tipoMensagemImportacao(): 'sucesso' | 'parcial' | 'sem_novos_dados' {
    if (!this.totalImportados) return 'sem_novos_dados';
    if (this.totalImportados && this.temDuplicadosImportacao) return 'parcial';
    return 'sucesso';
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

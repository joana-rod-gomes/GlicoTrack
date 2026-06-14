import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { AtividadeFisicaService } from '../../../core/services/atividade-fisica.service';
import { MedicoService } from '../../../core/services/medico.service';
import {
  AtividadeFisicaPaciente,
  IntensidadeAtividade,
  ResumoAtividadeFisica
} from '../../../shared/models/atividade-fisica.model';
import { calcularResumoAtividadeFisica } from './calcular-resumo-atividade-fisica';
import {
  ClassificacaoAtividade,
  IntervaloRecomendacaoAtividade,
  OBJETIVO_MODERADA_MIN_SEMANAL,
  classificarAtividade,
  minutosEquivalentesModerados,
  recomendacaoModeradaPorPeriodo,
  recomendacaoVigorosaPorPeriodo
} from '../../../shared/utils/atividade-fisica-recomendacoes';

type PeriodoVisual = 'dia' | 'semana' | 'quatroSemanas' | 'ano';
const OBJETIVO_SEMANAL = OBJETIVO_MODERADA_MIN_SEMANAL;

interface IntervaloTemporal {
  inicio: Date;
  fim: Date;
}

interface PontoGrafico {
  chave: string;
  label: string;
  labelCompleta: string;
  minutos: number;
  calorias: number;
  atividades: number;
  intensidade: string;
  percentagem: number;
  minutosEquivalentes: number;
}

interface ResumoPeriodoLongo {
  mediaModerada: number;
  mediaAlta: number;
  mediaTotal: number;
}

interface LinhaSemana extends PontoGrafico {
  percentagemObjetivo: number;
}

@Component({
  selector: 'app-medico-atividade-fisica',
  imports: [CommonModule, FormsModule],
  templateUrl: './medico-atividade-fisica.component.html',
  styleUrl: './medico-atividade-fisica.component.css'
})
export class MedicoAtividadeFisicaComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly atividadeService = inject(AtividadeFisicaService);
  private readonly medicoService = inject(MedicoService);
  private readonly changeDetector = inject(ChangeDetectorRef);

  readonly periodos: { valor: PeriodoVisual; label: string }[] = [
    { valor: 'dia', label: '1 dia' },
    { valor: 'semana', label: '7 dias' },
    { valor: 'quatroSemanas', label: '4 semanas' },
    { valor: 'ano', label: '1 ano' }
  ];

  pacienteId = '';
  pacienteNome = 'Paciente';
  atividades: AtividadeFisicaPaciente[] = [];
  atividadesFiltradas: AtividadeFisicaPaciente[] = [];
  tiposDisponiveis: string[] = [];
  tipoAtividade = '';
  intensidade: IntensidadeAtividade | '' = '';
  periodo: PeriodoVisual = 'semana';
  dataReferencia = this.inicioDoDia(new Date());
  resumo: ResumoAtividadeFisica = calcularResumoAtividadeFisica([]);
  mostrarTodosDias = false;
  mostrarTodasSemanas = false;
  loading = true;
  error = '';

  ngOnInit(): void {
    this.pacienteId = this.route.snapshot.paramMap.get('id') || '';
    this.carregarInicial();
  }

  carregarInicial(): void {
    if (!this.pacienteId) {
      this.error = 'Paciente inválido.';
      this.loading = false;
      return;
    }

    this.loading = true;
    forkJoin({
      paciente: this.medicoService.getPacienteById(this.pacienteId),
      atividades: this.atividadeService.getAtividadesPorPaciente(this.pacienteId)
    }).pipe(finalize(() => {
      this.loading = false;
      this.changeDetector.markForCheck();
    })).subscribe({
      next: ({ paciente, atividades }) => {
        this.pacienteNome = paciente.nome;
        this.atividades = atividades;
        this.tiposDisponiveis = [...new Set(atividades.map((item) => item.tipoAtividade).filter(Boolean))].sort();
        this.aplicarFiltros();
      },
      error: () => this.error = 'Não foi possível carregar o histórico de atividade física.'
    });
  }

  selecionarPeriodo(periodo: PeriodoVisual): void {
    this.periodo = periodo;
    this.aplicarFiltros();
  }

  navegarPeriodo(direcao: -1 | 1): void {
    const referencia = new Date(this.dataReferencia);

    if (this.periodo === 'dia') referencia.setDate(referencia.getDate() + direcao);
    if (this.periodo === 'semana') referencia.setDate(referencia.getDate() + (7 * direcao));
    if (this.periodo === 'quatroSemanas') referencia.setDate(referencia.getDate() + (28 * direcao));
    if (this.periodo === 'ano') referencia.setFullYear(referencia.getFullYear() + direcao);

    this.dataReferencia = this.inicioDoDia(referencia);
    this.aplicarFiltros();
  }

  aplicarFiltros(): void {
    const { inicio, fim } = this.intervaloAtual;

    this.atividadesFiltradas = this.atividades.filter((atividade) => {
      const data = new Date(atividade.dataHora);
      const correspondeData = !Number.isNaN(data.getTime()) && data >= inicio && data <= fim;
      const correspondeTipo = !this.tipoAtividade || atividade.tipoAtividade === this.tipoAtividade;
      const correspondeIntensidade = !this.intensidade || atividade.intensidade === this.intensidade;
      return correspondeData && correspondeTipo && correspondeIntensidade;
    });

    this.resumo = calcularResumoAtividadeFisica(this.atividadesFiltradas);
    this.mostrarTodosDias = false;
    this.mostrarTodasSemanas = false;
  }

  limparFiltrosSecundarios(): void {
    this.tipoAtividade = '';
    this.intensidade = '';
    this.aplicarFiltros();
  }

  get intervaloAtual(): IntervaloTemporal {
    const fim = this.fimDoDia(this.dataReferencia);
    const inicio = this.inicioDoDia(this.dataReferencia);

    if (this.periodo === 'semana') inicio.setDate(inicio.getDate() - 6);
    if (this.periodo === 'quatroSemanas') inicio.setDate(inicio.getDate() - 27);
    if (this.periodo === 'ano') inicio.setFullYear(inicio.getFullYear() - 1);

    return { inicio, fim };
  }

  get intervaloLabel(): string {
    const { inicio, fim } = this.intervaloAtual;
    if (this.periodo === 'dia') return this.formatarData(inicio, { day: '2-digit', month: '2-digit', year: 'numeric' });
    if (this.periodo === 'ano') {
      return `${this.formatarData(inicio, { month: 'short', year: 'numeric' })} - ${this.formatarData(fim, { month: 'short', year: 'numeric' })}`;
    }
    return `${this.formatarData(inicio, { day: '2-digit', month: 'short' })} - ${this.formatarData(fim, { day: '2-digit', month: 'short', year: 'numeric' })}`;
  }

  get tituloResumo(): string {
    return ({
      dia: 'Resumo diário',
      semana: 'Resumo semanal',
      quatroSemanas: 'Resumo das últimas 4 semanas',
      ano: 'Resumo anual'
    })[this.periodo];
  }

  get tituloGrafico(): string {
    if (this.periodo === 'quatroSemanas') return 'Totais diários';
    if (this.periodo === 'ano') return 'Totais Semanais';
    return this.periodo === 'dia' ? 'Atividade ao longo do dia' : 'Minutos de atividade por dia';
  }

  get mostrarRecomendacao(): boolean {
    return this.periodo === 'dia' || this.periodo === 'semana';
  }

  get objetivoGraficoLabel(): string {
    return this.periodo === 'quatroSemanas' || this.periodo === 'ano'
      ? 'Objetivo semanal'
      : 'Mínimo recomendado';
  }

  get recomendacaoPeriodo(): IntervaloRecomendacaoAtividade {
    return recomendacaoModeradaPorPeriodo(this.periodo);
  }

  get objetivoPeriodo(): number {
    return this.recomendacaoPeriodo.minimo;
  }

  get objetivoMaximoPeriodo(): number {
    return this.recomendacaoPeriodo.maximo;
  }

  get recomendacaoVigorosaPeriodo(): IntervaloRecomendacaoAtividade {
    return recomendacaoVigorosaPorPeriodo(this.periodo);
  }

  get percentagemObjetivo(): number {
    return Math.min(100, (this.resumo.minutosEquivalentes / this.objetivoPeriodo) * 100);
  }

  get classificacaoAtividade(): ClassificacaoAtividade {
    return classificarAtividade(
      this.resumo.minutosEquivalentes,
      this.objetivoPeriodo,
      this.atividadesFiltradas.length > 0
    );
  }

  get mensagemObjetivo(): string {
    const falta = Math.max(0, this.objetivoPeriodo - this.resumo.minutosEquivalentes);
    if (this.classificacaoAtividade === 'sem_dados') return 'Sem dados de atividade física no período.';
    if (this.classificacaoAtividade === 'dentro_recomendado') return 'Dentro do recomendado para o período.';
    return `Faltam ${falta} min de atividade para atingir o mínimo recomendado.`;
  }

  get textoClassificacaoAtividade(): string {
    if (this.classificacaoAtividade === 'sem_dados') return 'Sem dados';
    if (this.classificacaoAtividade === 'abaixo_recomendado') return 'Abaixo do recomendado';
    return 'Dentro do recomendado';
  }

  get classeClassificacaoAtividade(): string {
    if (this.classificacaoAtividade === 'sem_dados') return 'muted';
    if (this.classificacaoAtividade === 'abaixo_recomendado') return 'warning';
    return 'success';
  }

  get diasPeriodo(): number {
    const { inicio, fim } = this.intervaloAtual;
    return Math.max(1, Math.round((this.inicioDoDia(fim).getTime() - inicio.getTime()) / 86400000) + 1);
  }

  get mediaMinutos(): number {
    return this.resumo.totalMinutos / this.diasPeriodo;
  }

  get mediaCalorias(): number {
    return this.resumo.totalCalorias / this.diasPeriodo;
  }

  get resumoQuatroSemanas(): ResumoPeriodoLongo {
    return this.calcularResumoPorDivisor(this.diasPeriodo);
  }

  get resumoAnual(): ResumoPeriodoLongo {
    return this.calcularResumoPorDivisor(this.semanasPeriodo);
  }

  get linhasQuatroSemanas(): PontoGrafico[] {
    return this.agregarAtividadesPorDia()
      .filter((ponto) => ponto.atividades > 0)
      .reverse();
  }

  get linhasQuatroSemanasVisiveis(): PontoGrafico[] {
    return this.mostrarTodosDias ? this.linhasQuatroSemanas : this.linhasQuatroSemanas.slice(0, 8);
  }

  get linhasAno(): LinhaSemana[] {
    return this.agregarAtividadesPorSemana()
      .filter((ponto) => ponto.atividades > 0);
  }

  get linhasAnoVisiveis(): LinhaSemana[] {
    return this.mostrarTodasSemanas ? this.linhasAno : this.linhasAno.slice(0, 8);
  }

  get minutosPorIntensidade(): { intensidade: IntensidadeAtividade; total: number }[] {
    return (['baixa', 'moderada', 'alta'] as IntensidadeAtividade[]).map((intensidade) => ({
      intensidade,
      total: this.atividadesFiltradas
        .filter((atividade) => atividade.intensidade === intensidade)
        .reduce((soma, atividade) => soma + Number(atividade.duracaoMinutos || 0), 0)
    }));
  }

  get pontosGrafico(): PontoGrafico[] {
    if (this.periodo === 'dia') {
      return this.criarPontosPorRegisto();
    }

    if (this.periodo === 'ano') {
      return this.comPercentagens(this.adicionarLabelsMensais([...this.agregarAtividadesPorSemana()].reverse()));
    }

    return this.criarPontosPorDia();
  }

  get pontosComAtividade(): PontoGrafico[] {
    return this.pontosGrafico.filter((ponto) => ponto.atividades > 0);
  }

  get alturaObjetivoGrafico(): number {
    const pontos = this.pontosGrafico;
    const objetivoPorPonto = this.objetivoGraficoPorPonto;
    const maximo = Math.max(objetivoPorPonto, ...pontos.map((ponto) => ponto.minutosEquivalentes), 1);
    return 7 + ((objetivoPorPonto / maximo) * 70);
  }

  get objetivoGraficoPorPonto(): number {
    if (this.periodo === 'quatroSemanas' || this.periodo === 'ano') {
      return OBJETIVO_SEMANAL;
    }
    return this.periodo === 'dia' ? this.objetivoPeriodo : this.objetivoPeriodo / 7;
  }

  intensidadeLabel(intensidade: string): string {
    return intensidade ? intensidade.charAt(0).toUpperCase() + intensidade.slice(1) : 'Não registada';
  }

  intensidadeClass(intensidade: string): string {
    return `intensity-${intensidade}`;
  }

  trackById(_: number, item: AtividadeFisicaPaciente): string {
    return item._id;
  }

  trackByPonto(_: number, ponto: PontoGrafico): string {
    return ponto.chave;
  }

  private criarPontosPorRegisto(): PontoGrafico[] {
    const ordenadas = [...this.atividadesFiltradas].sort((a, b) => new Date(a.dataHora).getTime() - new Date(b.dataHora).getTime());
    return this.comPercentagens(ordenadas.map((atividade) => ({
      chave: atividade._id,
      label: this.formatarData(new Date(atividade.dataHora), { hour: '2-digit', minute: '2-digit' }),
      labelCompleta: atividade.tipoAtividade,
      minutos: Number(atividade.duracaoMinutos || 0),
      calorias: Number(atividade.caloriasEstimadas || 0),
      atividades: 1,
      intensidade: atividade.intensidade,
      percentagem: 0,
      minutosEquivalentes: minutosEquivalentesModerados(atividade.duracaoMinutos, atividade.intensidade)
    })));
  }

  private criarPontosPorDia(): PontoGrafico[] {
    return this.comPercentagens(this.agregarAtividadesPorDia());
  }

  private agregarAtividadesPorDia(): PontoGrafico[] {
    const { inicio, fim } = this.intervaloAtual;
    const pontos: PontoGrafico[] = [];
    const cursor = this.inicioDoDia(inicio);

    while (cursor <= fim) {
      const data = new Date(cursor);
      const atividades = this.atividadesFiltradas.filter((atividade) => this.mesmoDia(new Date(atividade.dataHora), data));
      pontos.push(this.criarPontoAgregado(
        this.chaveDia(data),
        this.formatarDiaMesCurto(data),
        this.formatarData(data, { weekday: 'long', day: '2-digit', month: 'long' }),
        atividades
      ));
      cursor.setDate(cursor.getDate() + 1);
    }

    return pontos;
  }

  private agregarAtividadesPorSemana(): LinhaSemana[] {
    const { inicio, fim } = this.intervaloAtual;
    const semanas: LinhaSemana[] = [];
    const cursor = this.fimDoDia(fim);

    while (cursor >= inicio) {
      const fimSemana = new Date(cursor);
      const inicioSemana = this.inicioDoDia(new Date(cursor));
      inicioSemana.setDate(inicioSemana.getDate() - 6);
      if (inicioSemana < inicio) inicioSemana.setTime(inicio.getTime());

      const atividades = this.atividadesFiltradas.filter((atividade) => {
        const data = new Date(atividade.dataHora);
        return data >= inicioSemana && data <= fimSemana;
      });
      const ponto = this.criarPontoAgregado(
        `${this.chaveDia(inicioSemana)}-${this.chaveDia(fimSemana)}`,
        this.obterLabelSemana(inicioSemana, fimSemana),
        this.obterLabelSemana(inicioSemana, fimSemana),
        atividades
      );
      semanas.push({
        ...ponto,
        percentagemObjetivo: this.calcularPercentagemObjetivoSemanal(ponto.minutosEquivalentes)
      });
      cursor.setTime(inicioSemana.getTime());
      cursor.setMilliseconds(cursor.getMilliseconds() - 1);
    }

    return semanas;
  }

  private criarPontoAgregado(
    chave: string,
    label: string,
    labelCompleta: string,
    atividades: AtividadeFisicaPaciente[]
  ): PontoGrafico {
    return {
      chave,
      label,
      labelCompleta,
      minutos: atividades.reduce((soma, atividade) => soma + Number(atividade.duracaoMinutos || 0), 0),
      calorias: atividades.reduce((soma, atividade) => soma + Number(atividade.caloriasEstimadas || 0), 0),
      atividades: atividades.length,
      intensidade: this.intensidadePredominante(atividades),
      percentagem: 0,
      minutosEquivalentes: atividades.reduce(
        (total, atividade) => total + minutosEquivalentesModerados(atividade.duracaoMinutos, atividade.intensidade),
        0
      )
    };
  }

  private comPercentagens(pontos: PontoGrafico[]): PontoGrafico[] {
    const objetivoPorPonto = this.objetivoGraficoPorPonto;
    const maximo = Math.max(objetivoPorPonto, ...pontos.map((ponto) => ponto.minutosEquivalentes), 1);
    return pontos.map((ponto) => ({ ...ponto, percentagem: (ponto.minutosEquivalentes / maximo) * 100 }));
  }

  private adicionarLabelsMensais(pontos: PontoGrafico[]): PontoGrafico[] {
    let mesAnterior = -1;
    return pontos.map((ponto) => {
      const [ano, mes, dia] = ponto.chave.split('-').slice(0, 3).map(Number);
      const data = new Date(ano || 0, (mes || 1) - 1, dia || 1);
      const mesAtual = data.getMonth();
      const label = mesAtual === mesAnterior ? '' : this.formatarMesCurto(data);
      mesAnterior = mesAtual;
      return { ...ponto, label };
    });
  }

  private intensidadePredominante(atividades: AtividadeFisicaPaciente[]): string {
    const totais = new Map<string, number>();
    atividades.forEach((atividade) => {
      totais.set(atividade.intensidade, (totais.get(atividade.intensidade) || 0) + Number(atividade.duracaoMinutos || 0));
    });
    return [...totais.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || '';
  }

  private calcularResumoPorDivisor(divisor: number): ResumoPeriodoLongo {
    const totalIntensidade = (intensidade: IntensidadeAtividade) => this.atividadesFiltradas
      .filter((atividade) => atividade.intensidade === intensidade)
      .reduce((total, atividade) => total + Number(atividade.duracaoMinutos || 0), 0);

    return {
      mediaModerada: totalIntensidade('moderada') / divisor,
      mediaAlta: totalIntensidade('alta') / divisor,
      mediaTotal: this.resumo.minutosEquivalentes / divisor
    };
  }

  private get semanasPeriodo(): number {
    return Math.max(1, this.agregarAtividadesPorSemana().length);
  }

  private calcularPercentagemObjetivoSemanal(totalMinutos: number): number {
    return Math.round((totalMinutos / OBJETIVO_SEMANAL) * 100);
  }

  private obterLabelSemana(inicio: Date, fim: Date): string {
    if (inicio.getFullYear() === fim.getFullYear() && inicio.getMonth() === fim.getMonth()) {
      return `${this.formatarMesCurto(inicio)} ${inicio.getDate()}-${fim.getDate()}`;
    }
    return `${this.formatarMesCurto(inicio)} ${inicio.getDate()}-${this.formatarMesCurto(fim)} ${fim.getDate()}`;
  }

  private formatarDiaMesCurto(data: Date): string {
    return `${this.formatarMesCurto(data)} ${data.getDate()}`;
  }

  private formatarMesCurto(data: Date): string {
    const mes = this.formatarData(data, { month: 'short' }).replace('.', '');
    return `${mes.charAt(0).toUpperCase()}${mes.slice(1)}`;
  }

  private inicioDoDia(data: Date): Date {
    const resultado = new Date(data);
    resultado.setHours(0, 0, 0, 0);
    return resultado;
  }

  private fimDoDia(data: Date): Date {
    const resultado = new Date(data);
    resultado.setHours(23, 59, 59, 999);
    return resultado;
  }

  private mesmoDia(a: Date, b: Date): boolean {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }

  private chaveDia(data: Date): string {
    return `${data.getFullYear()}-${data.getMonth() + 1}-${data.getDate()}`;
  }

  private formatarData(data: Date, opcoes: Intl.DateTimeFormatOptions): string {
    return new Intl.DateTimeFormat('pt-PT', opcoes).format(data);
  }
}

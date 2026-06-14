import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { finalize } from 'rxjs';
import { MedicoService } from '../../../core/services/medico.service';
import {
  DiaAlimentarClinico,
  HistoricoAlimentarClinico,
  PeriodoAlimentarClinico,
  PontoAlimentarClinico,
  RefeicaoAlimentarClinico
} from '../../../shared/models/historico-alimentar-clinico.model';

interface IntervaloTemporal {
  inicio: Date;
  fim: Date;
}

interface AlertaAgrupado {
  tipo: string;
  ocorrencias: number;
}

interface AlertasPorDia {
  data: string;
  alertas: AlertaAgrupado[];
  total: number;
}

type PeriodoFiltro = 'todos' | 'ultimos7' | 'ultimos30' | 'mesAtual' | 'personalizado';
type EstadoFiltro = 'todos' | 'dentro' | 'acima';
type OrdenacaoDias = 'recente' | 'antigo';

@Component({
  selector: 'app-historico-alimentar-clinico',
  imports: [CommonModule, FormsModule],
  templateUrl: './historico-alimentar-clinico.component.html',
  styleUrl: './historico-alimentar-clinico.component.css'
})
export class HistoricoAlimentarClinicoComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly medicoService = inject(MedicoService);
  private readonly changeDetector = inject(ChangeDetectorRef);

  readonly periodos: { valor: PeriodoAlimentarClinico; label: string }[] = [
    { valor: 'dia', label: '1 dia' },
    { valor: 'semana', label: '7 dias' },
    { valor: 'quatroSemanas', label: '4 semanas' },
    { valor: 'ano', label: '1 ano' }
  ];

  pacienteId = '';
  periodo: PeriodoAlimentarClinico = 'semana';
  dataReferencia = this.inicioDoDia(new Date());
  historico: HistoricoAlimentarClinico | null = null;
  diasExpandidos = new Set<string>();
  refeicoesExpandidas = new Set<string>();
  alimentosExpandidos = new Set<string>();
  mostrarTodosDias = false;
  periodoFiltro: PeriodoFiltro = 'todos';
  estadoFiltro: EstadoFiltro = 'todos';
  ordenacaoDias: OrdenacaoDias = 'recente';
  dataInicialFiltro = '';
  dataFinalFiltro = '';
  readonly limiteRefeicoesVisiveis = 3;
  readonly limiteAlimentosVisiveis = 5;
  loading = true;
  error = '';

  ngOnInit(): void {
    this.pacienteId = this.route.snapshot.paramMap.get('id') || '';
    this.carregar();
  }

  selecionarPeriodo(periodo: PeriodoAlimentarClinico): void {
    this.periodo = periodo;
    this.carregar();
  }

  navegarPeriodo(direcao: -1 | 1): void {
    const referencia = new Date(this.dataReferencia);
    if (this.periodo === 'dia') referencia.setDate(referencia.getDate() + direcao);
    if (this.periodo === 'semana') referencia.setDate(referencia.getDate() + (7 * direcao));
    if (this.periodo === 'quatroSemanas') referencia.setDate(referencia.getDate() + (28 * direcao));
    if (this.periodo === 'ano') referencia.setFullYear(referencia.getFullYear() + direcao);
    this.dataReferencia = this.inicioDoDia(referencia);
    this.carregar();
  }

  selecionarData(event: Event): void {
    const valor = (event.target as HTMLInputElement).value;
    if (!valor) return;
    const data = new Date(`${valor}T12:00:00`);
    if (Number.isNaN(data.getTime())) return;
    this.periodo = 'dia';
    this.dataReferencia = this.inicioDoDia(data);
    this.carregar();
  }

  carregar(): void {
    if (!this.pacienteId) {
      this.loading = false;
      this.error = 'Paciente inválido.';
      return;
    }
    const { inicio, fim } = this.intervaloAtual;
    this.reiniciarEstadosListas();
    this.loading = true;
    this.error = '';
    this.medicoService.getHistoricoAlimentarClinico(
      this.pacienteId,
      this.formatarDataApi(inicio),
      this.formatarDataApi(fim)
    ).pipe(finalize(() => {
      this.loading = false;
      this.changeDetector.markForCheck();
    })).subscribe({
      next: (historico) => {
        this.historico = historico;
      },
      error: () => this.error = 'Não foi possível carregar a análise alimentar do paciente.'
    });
  }

  alternarDia(data: string): void {
    const atualizados = new Set(this.diasExpandidos);
    atualizados.has(data) ? atualizados.delete(data) : atualizados.add(data);
    this.diasExpandidos = atualizados;
  }

  diaExpandido(data: string): boolean {
    return this.diasExpandidos.has(data);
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
    if (this.periodo === 'ano') return `${this.formatarData(inicio, { month: 'short', year: 'numeric' })} - ${this.formatarData(fim, { month: 'short', year: 'numeric' })}`;
    return `${this.formatarData(inicio, { day: '2-digit', month: 'short' })} - ${this.formatarData(fim, { day: '2-digit', month: 'short', year: 'numeric' })}`;
  }

  get dataReferenciaInput(): string {
    return this.formatarDataApi(this.dataReferencia);
  }

  get diasComDados(): DiaAlimentarClinico[] {
    return [...(this.historico?.dias || [])]
      .filter((dia) => dia.totalRefeicoes > 0 || dia.alertas.length > 0)
      .reverse();
  }

  get limiteDiasVisiveis(): number {
    if (this.periodo === 'quatroSemanas') return 7;
    if (this.periodo === 'ano') return 10;
    return this.diasFiltrados.length;
  }

  get diasVisiveis(): DiaAlimentarClinico[] {
    return this.mostrarTodosDias ? this.diasFiltrados : this.diasFiltrados.slice(0, this.limiteDiasVisiveis);
  }

  get diasFiltrados(): DiaAlimentarClinico[] {
    const intervalo = this.intervaloFiltro;
    return this.diasComDados
      .filter((dia) => !intervalo || (dia.data >= intervalo.inicio && dia.data <= intervalo.fim))
      .filter((dia) => this.estadoFiltro === 'todos' || dia.comparacaoPlano.estado === this.estadoFiltro)
      .sort((a, b) => this.ordenacaoDias === 'recente'
        ? b.data.localeCompare(a.data)
        : a.data.localeCompare(b.data));
  }

  get erroFiltroDatas(): string {
    return this.periodoFiltro === 'personalizado'
      && this.dataInicialFiltro
      && this.dataFinalFiltro
      && this.dataInicialFiltro > this.dataFinalFiltro
      ? 'A data inicial não pode ser posterior à data final.'
      : '';
  }

  get contadorDiasFiltrados(): string {
    const total = this.diasFiltrados.length;
    return total === 1 ? '1 dia com dados' : `${total} dias com dados`;
  }

  get alertasPorDia(): AlertasPorDia[] {
    return (this.historico?.dias || [])
      .filter((dia) => dia.alertas.length > 0)
      .map((dia) => this.agruparAlertasDoDia(dia))
      .sort((a, b) => b.data.localeCompare(a.data));
  }

  alternarTodosDias(): void {
    this.mostrarTodosDias = !this.mostrarTodosDias;
  }

  atualizarFiltros(): void {
    this.mostrarTodosDias = false;
  }

  limparFiltros(): void {
    this.periodoFiltro = 'todos';
    this.estadoFiltro = 'todos';
    this.ordenacaoDias = 'recente';
    this.dataInicialFiltro = '';
    this.dataFinalFiltro = '';
    this.atualizarFiltros();
  }

  refeicoesVisiveis(dia: DiaAlimentarClinico): RefeicaoAlimentarClinico[] {
    return this.refeicoesExpandidas.has(dia.data)
      ? dia.refeicoes
      : dia.refeicoes.slice(0, this.limiteRefeicoesVisiveis);
  }

  alternarRefeicoes(data: string): void {
    this.alternarNoConjunto(this.refeicoesExpandidas, data);
  }

  alimentosVisiveis(refeicao: RefeicaoAlimentarClinico): RefeicaoAlimentarClinico['alimentos'] {
    return this.alimentosExpandidos.has(refeicao.id)
      ? refeicao.alimentos
      : refeicao.alimentos.slice(0, this.limiteAlimentosVisiveis);
  }

  alternarAlimentos(refeicaoId: string): void {
    this.alternarNoConjunto(this.alimentosExpandidos, refeicaoId);
  }

  get pontosGrafico(): PontoAlimentarClinico[] {
    const dias = this.historico?.dias || [];
    if (this.periodo === 'dia') {
      return (dias[0]?.refeicoes || []).map((refeicao) => ({
        chave: refeicao.id,
        label: this.formatarData(new Date(refeicao.dataHora), { hour: '2-digit', minute: '2-digit' }),
        labelCompleta: refeicao.nome,
        calorias: refeicao.totais.calorias,
        hidratos: refeicao.totais.hidratos,
        refeicoes: 1
      }));
    }
    if (this.periodo === 'ano') return this.agregarPorMes(dias);
    return dias.map((dia) => ({
      chave: dia.data,
      label: this.formatarData(new Date(`${dia.data}T12:00:00`), { day: '2-digit', month: 'short' }),
      labelCompleta: this.formatarData(new Date(`${dia.data}T12:00:00`), { weekday: 'long', day: '2-digit', month: 'long' }),
      calorias: dia.totais.calorias,
      hidratos: dia.totais.hidratos,
      refeicoes: dia.totalRefeicoes
    }));
  }

  get reparticaoMacros(): { label: string; valor: number; percentagem: number }[] {
    const resumo = this.historico?.resumo;
    const hidratos = (resumo?.mediaHidratosDia || 0) * 4;
    const proteina = (resumo?.mediaProteinaDia || 0) * 4;
    const gordura = (resumo?.mediaGorduraDia || 0) * 9;
    const total = hidratos + proteina + gordura || 1;
    return [
      { label: 'Hidratos', valor: resumo?.mediaHidratosDia || 0, percentagem: hidratos / total * 100 },
      { label: 'Proteína', valor: resumo?.mediaProteinaDia || 0, percentagem: proteina / total * 100 },
      { label: 'Gordura', valor: resumo?.mediaGorduraDia || 0, percentagem: gordura / total * 100 }
    ];
  }

  get refeicoesPorTipo(): { label: string; total: number; percentagem: number }[] {
    const totais = new Map<string, number>();
    this.historico?.dias.forEach((dia) => dia.refeicoes.forEach((refeicao) => {
      totais.set(refeicao.nome, (totais.get(refeicao.nome) || 0) + 1);
    }));
    const maximo = Math.max(...totais.values(), 1);
    return [...totais.entries()].sort((a, b) => b[1] - a[1])
      .map(([label, total]) => ({ label, total, percentagem: total / maximo * 100 }));
  }

  altura(valor: number, campo: 'calorias' | 'hidratos'): number {
    const maximo = Math.max(...this.pontosGrafico.map((ponto) => ponto[campo]), 1);
    return valor / maximo * 100;
  }

  estadoLabel(dia: DiaAlimentarClinico): string {
    if (dia.comparacaoPlano.estado === 'acima') return 'Acima do plano';
    if (dia.comparacaoPlano.estado === 'dentro') return 'Dentro do plano';
    if (dia.comparacaoPlano.estado === 'abaixo') return 'Abaixo do plano';
    if (dia.comparacaoPlano.estado === 'plano_sem_refeicoes' || dia.comparacaoPlano.estado === 'sem_meta') {
      return 'Plano sem refeições para este dia';
    }
    return 'Sem plano ativo nesta data';
  }

  temLimite(valor: number | null | undefined): boolean {
    return Number(valor) > 0;
  }

  diaSemanaLabel(data: string): string {
    return this.formatarData(new Date(`${data}T12:00:00`), { weekday: 'long' });
  }

  dataCompletaLabel(data: string): string {
    return this.formatarData(new Date(`${data}T12:00:00`), {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });
  }

  larguraBarra(valor: number | null | undefined): number {
    return Math.min(100, Math.max(0, valor || 0));
  }

  classeBarraPlano(percentagem: number | null | undefined): string {
    if (percentagem === null || percentagem === undefined) return 'sem-limite';
    if (percentagem < 90) return 'abaixo';
    if (percentagem <= 110) return 'dentro';
    return 'acima';
  }

  diferencaLabel(valor: number | null | undefined, unidade: string): string {
    const diferenca = Number(valor) || 0;
    const sinal = diferenca > 0 ? '+' : '';
    return `${sinal}${new Intl.NumberFormat('pt-PT', { maximumFractionDigits: 1 }).format(diferenca)} ${unidade}`;
  }

  alertasAgrupados(dia: DiaAlimentarClinico): AlertasPorDia {
    return this.agruparAlertasDoDia(dia);
  }

  totalAlertasLabel(total: number): string {
    return `${total} ${total === 1 ? 'alerta alimentar' : 'alertas alimentares'}`;
  }

  alimentosLabel(refeicao: RefeicaoAlimentarClinico): string {
    if (!refeicao.alimentos.length) return 'Sem alimentos detalhados';
    const visiveis = refeicao.alimentos.slice(0, 3).map((alimento) => alimento.nome).join(', ');
    const restantes = refeicao.alimentos.length - 3;
    return restantes > 0 ? `${visiveis} e mais ${restantes}` : visiveis;
  }

  trackByDia(_: number, dia: DiaAlimentarClinico): string {
    return dia.data;
  }

  trackByRefeicao(_: number, refeicao: RefeicaoAlimentarClinico): string {
    return refeicao.id;
  }

  trackByPonto(_: number, ponto: PontoAlimentarClinico): string {
    return ponto.chave;
  }

  private alternarNoConjunto(conjunto: Set<string>, chave: string): void {
    conjunto.has(chave) ? conjunto.delete(chave) : conjunto.add(chave);
  }

  private reiniciarEstadosListas(): void {
    this.diasExpandidos.clear();
    this.refeicoesExpandidas.clear();
    this.alimentosExpandidos.clear();
    this.mostrarTodosDias = false;
  }

  private agregarPorMes(dias: DiaAlimentarClinico[]): PontoAlimentarClinico[] {
    const meses = new Map<string, PontoAlimentarClinico>();
    dias.forEach((dia) => {
      const data = new Date(`${dia.data}T12:00:00`);
      const chave = `${data.getFullYear()}-${data.getMonth()}`;
      const atual = meses.get(chave) || {
        chave,
        label: this.formatarData(data, { month: 'short' }),
        labelCompleta: this.formatarData(data, { month: 'long', year: 'numeric' }),
        calorias: 0,
        hidratos: 0,
        refeicoes: 0
      };
      atual.calorias += dia.totais.calorias;
      atual.hidratos += dia.totais.hidratos;
      atual.refeicoes += dia.totalRefeicoes;
      meses.set(chave, atual);
    });
    return [...meses.values()];
  }

  private agruparAlertasDoDia(dia: DiaAlimentarClinico): AlertasPorDia {
    const ocorrenciasPorTipo = new Map<string, number>();
    dia.alertas.forEach((alerta) => {
      ocorrenciasPorTipo.set(alerta.tipo, (ocorrenciasPorTipo.get(alerta.tipo) || 0) + 1);
    });

    return {
      data: dia.data,
      total: dia.alertas.length,
      alertas: [...ocorrenciasPorTipo.entries()]
        .map(([tipo, ocorrencias]) => ({ tipo, ocorrencias }))
        .sort((a, b) => a.tipo.localeCompare(b.tipo, 'pt-PT'))
    };
  }

  private get intervaloFiltro(): { inicio: string; fim: string } | null {
    if (this.periodoFiltro === 'todos' || this.erroFiltroDatas) return null;
    if (this.periodoFiltro === 'personalizado') {
      return {
        inicio: this.dataInicialFiltro || '0000-01-01',
        fim: this.dataFinalFiltro || '9999-12-31'
      };
    }

    const hoje = this.inicioDoDia(new Date());
    const inicio = this.inicioDoDia(hoje);
    if (this.periodoFiltro === 'ultimos7') inicio.setDate(inicio.getDate() - 6);
    if (this.periodoFiltro === 'ultimos30') inicio.setDate(inicio.getDate() - 29);
    if (this.periodoFiltro === 'mesAtual') inicio.setDate(1);
    return { inicio: this.formatarDataApi(inicio), fim: this.formatarDataApi(hoje) };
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

  private formatarDataApi(data: Date): string {
    return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`;
  }

  private formatarData(data: Date, opcoes: Intl.DateTimeFormatOptions): string {
    return new Intl.DateTimeFormat('pt-PT', opcoes).format(data);
  }
}

export type IntensidadeAtividade = 'baixa' | 'moderada' | 'alta';

export interface AtividadeFisicaPaciente {
  _id: string;
  pacienteId: string;
  tipoAtividade: string;
  duracaoMinutos: number;
  intensidade: IntensidadeAtividade;
  caloriasEstimadas?: number;
  dataHora: string;
  observacoes?: string;
}

export interface AtividadeFisicaFiltros {
  dataInicio?: string;
  dataFim?: string;
  tipoAtividade?: string;
  intensidade?: IntensidadeAtividade;
}

export interface DistribuicaoAtividade {
  label: string;
  total: number;
  percentagem: number;
}

export interface ResumoAtividadeFisica {
  totalAtividades: number;
  totalMinutos: number;
  minutosEquivalentes: number;
  totalCalorias: number;
  mediaDuracao: number;
  atividadeMaisFrequente: string;
  intensidadePredominante: string;
  minutosSemana: number;
  percentagemObjetivoSemanal: number;
  nivelAtividade: string;
  descricaoNivel: string;
  recomendacoes: string[];
  minutosPorDia: DistribuicaoAtividade[];
  caloriasPorDia: DistribuicaoAtividade[];
  distribuicaoPorIntensidade: DistribuicaoAtividade[];
  distribuicaoPorTipoAtividade: DistribuicaoAtividade[];
}

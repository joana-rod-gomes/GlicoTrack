export interface PlanoRefeicoesResumo {
  id: string;
  pacienteId: string;
  pacienteNome: string;
  nomePlano: string;
  dataInicio: string;
  dataFim: string;
  estado: string;
  estadoLabel: string;
  suspenso: boolean;
  criadoPor: string;
  mediaCaloriasDiaria?: number | null;
  totalCalorias: number;
}

export interface ItemPlanoRefeicoes {
  alimentoId?: string;
  nomeAlimento?: string;
  quantidadeGramas?: number;
  categoria: string;
  descricao: string;
  quantidade: string;
  proteina: number;
  hidratos: number;
  acucares: number;
  fibra: number;
  gordura: number;
  calorias: number;
}

export interface RefeicaoPlanoRefeicoes {
  tipo: string;
  nome: string;
  horaSugerida?: string;
  observacoes?: string;
  itens: ItemPlanoRefeicoes[];
  totais?: TotaisPlanoRefeicoes;
  avaliacao?: 'adequado' | 'moderado' | 'nao_adequado';
}

export interface TotaisPlanoRefeicoes {
  proteina: number;
  hidratos: number;
  acucares: number;
  fibra: number;
  gordura: number;
  calorias: number;
}

export interface RefeicaoPlaneadaDetalhe {
  id: string;
  dataHora?: string;
  tipoRefeicao: string;
  alimentos: string[];
  calorias: number;
  hidratosCarbono: number;
  acucares: number;
  avaliacao: string;
}

export interface PlanoRefeicoesDetalhe extends PlanoRefeicoesResumo {
  observacoes: string;
  refeicoesPlaneadas: RefeicaoPlaneadaDetalhe[];
  refeicoes: RefeicaoPlanoRefeicoes[];
  dias: DiaPlanoRefeicoes[];
  totais: TotaisPlanoRefeicoes;
}

export interface DiaPlanoRefeicoes {
  diaSemana: string;
  data?: string;
  refeicoes: RefeicaoPlanoRefeicoes[];
  totaisDia?: TotaisPlanoRefeicoes;
}

export interface PlanoRefeicoesFiltros {
  pacienteId?: string;
  estado?: string;
}

export interface GuardarPlanoRefeicoesPayload {
  pacienteId?: string;
  nomePlano: string;
  dataInicio: string;
  dataFim: string;
  observacoes?: string;
  dias: DiaPlanoRefeicoes[];
  refeicoes?: RefeicaoPlanoRefeicoes[];
  totais?: TotaisPlanoRefeicoes;
}

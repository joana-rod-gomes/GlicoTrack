export interface PlanoRefeicoesResumo {
  id: string;
  pacienteId: string;
  pacienteNome: string;
  nomePlano: string;
  dataInicio: string;
  dataFim: string;
  estado: string;
  estadoLabel: string;
  avaliacaoGlobal: string;
  avaliacaoGlobalLabel: string;
  criadoPor: string;
  totalCalorias: number;
}

export interface ItemPlanoRefeicoes {
  categoria: string;
  descricao: string;
  quantidade: string;
  proteina: number;
  hidratos: number;
  gordura: number;
  calorias: number;
}

export interface RefeicaoPlanoRefeicoes {
  tipo: string;
  nome: string;
  itens: ItemPlanoRefeicoes[];
}

export interface TotaisPlanoRefeicoes {
  proteina: number;
  hidratos: number;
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
  totais: TotaisPlanoRefeicoes;
}

export interface PlanoRefeicoesFiltros {
  pacienteId?: string;
  estado?: string;
  avaliacaoGlobal?: string;
}

export interface GuardarPlanoRefeicoesPayload {
  pacienteId?: string;
  nomePlano: string;
  dataInicio: string;
  dataFim: string;
  estado: string;
  avaliacaoGlobal?: string;
  observacoes?: string;
  refeicoes: RefeicaoPlanoRefeicoes[];
  totais?: TotaisPlanoRefeicoes;
}

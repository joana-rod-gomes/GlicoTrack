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
}

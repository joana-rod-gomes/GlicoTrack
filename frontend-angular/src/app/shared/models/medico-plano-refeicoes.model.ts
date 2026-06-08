export type EstadoPlano = 'Ativo' | 'Rascunho' | 'Avaliado' | 'Arquivado';
export type AvaliacaoPlano = 'Adequado' | 'Moderado' | 'Não adequado' | 'Não avaliado';

export interface PlanoRefeicoesPaciente {
  pacienteId: string;
  objetivoPrincipal: string;
  estadoPlano: EstadoPlano;
  recomendacoes: string[];
  refeicoes: RefeicaoPlaneada[];
}

export interface RefeicaoPlaneada {
  id: string;
  dia: string;
  tipoRefeicao: string;
  alimentos: string[];
  calorias: number;
  hidratosCarbono: number;
  acucares: number;
  avaliacao: AvaliacaoPlano;
}

export interface ResumoPlanoRefeicoes {
  caloriasDiariasMedias: number;
  hidratosCarbonoMedios: number;
  acucaresMedios: number;
  avaliacaoGlobal: AvaliacaoPlano;
}

export interface ObservacaoPlano {
  id: string;
  texto: string;
  data: string;
}

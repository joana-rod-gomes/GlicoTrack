export type EstadoPlano = 'Por iniciar' | 'Ativo' | 'Finalizado' | 'Suspenso';
export type AvaliacaoPlano = 'Adequado' | 'Moderado' | 'Não adequado' | 'Não avaliado';

export interface PlanoRefeicoesPaciente {
  pacienteId: string;
  objetivoPrincipal: string;
  estadoPlano: EstadoPlano;
  refeicoes: RefeicaoPlaneada[];
  dias?: DiaPlanoPaciente[];
}

export interface DiaPlanoPaciente {
  diaSemana: string;
  refeicoes: {
    tipo: string;
    nome: string;
    horaSugerida?: string;
    avaliacao?: 'adequado' | 'moderado' | 'nao_adequado';
    itens: { nomeAlimento?: string; descricao?: string; quantidadeGramas?: number; quantidade?: string }[];
    totais?: { calorias: number; hidratos: number; proteina: number; gordura: number; acucares: number; fibra: number };
  }[];
  totaisDia?: { calorias: number; hidratos: number; proteina: number; gordura: number; acucares: number; fibra: number };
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
}

export interface ObservacaoPlano {
  id: string;
  texto: string;
  data: string;
}

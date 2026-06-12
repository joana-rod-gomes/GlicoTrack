export interface TotaisNutricionais {
  gordura: number;
  hidratos: number;
  proteina: number;
  calorias: number;
}

export interface AlimentoHistorico extends TotaisNutricionais {
  nome: string;
  quantidade: string;
  quantidadeGramas: number;
}

export interface RefeicaoHistorico {
  id: string;
  tipo: string;
  nome: string;
  dataHora: string;
  observacoes: string;
  alimentos: AlimentoHistorico[];
  totais: TotaisNutricionais;
}

export interface HistoricoAlimentarDia {
  paciente: { id: string; nome: string; email: string };
  data: string;
  planoAtivo: (TotaisNutricionais & { id: string; titulo: string; dataInicio: string; dataFim: string }) | null;
  multiplosPlanosAtivos: boolean;
  refeicoes: RefeicaoHistorico[];
  totaisDia: TotaisNutricionais;
  avisosPlano: {
    id: string;
    tipo: string;
    mensagem: string;
    gravidade: string;
    valorConsumido: number;
    limiteDefinido: number;
    data: string;
  }[];
  estatisticas: {
    percentagemCalorias: number;
    diferencas: TotaisNutricionais | null;
    reparticaoMacros: { hidratos: number; gordura: number; proteina: number };
    estadoMeta: 'abaixo' | 'dentro' | 'acima' | 'sem_meta';
  };
}

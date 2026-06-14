export type PeriodoAlimentarClinico = 'dia' | 'semana' | 'quatroSemanas' | 'ano';

export interface TotaisAlimentaresClinicos {
  calorias: number;
  hidratos: number;
  proteina: number;
  gordura: number;
  acucares: number;
  fibra: number;
}

export interface AlimentoAlimentarClinico {
  nome: string;
  quantidade: string;
  quantidadeGramas: number;
  calorias: number;
  hidratos: number;
  proteina: number;
  gordura: number;
}

export interface RefeicaoAlimentarClinico {
  id: string;
  tipo: string;
  nome: string;
  dataHora: string;
  observacoes: string;
  acucares: number;
  totais: Omit<TotaisAlimentaresClinicos, 'acucares'>;
  alimentos: AlimentoAlimentarClinico[];
}

export interface ComparacaoPlanoAlimentar {
  estado: 'sem_plano' | 'plano_sem_refeicoes' | 'sem_meta' | 'abaixo' | 'dentro' | 'acima';
  planoId: string | null;
  planoTitulo: string | null;
  metas: TotaisAlimentaresClinicos | null;
  percentagens: {
    calorias: number | null;
    hidratos: number | null;
    proteina: number | null;
    gordura: number | null;
    acucares: number | null;
    fibra: number | null;
  } | null;
  diferencas: TotaisAlimentaresClinicos | null;
}

export interface DiaAlimentarClinico {
  data: string;
  totalRefeicoes: number;
  totais: TotaisAlimentaresClinicos;
  comparacaoPlano: ComparacaoPlanoAlimentar;
  alertas: { id: string; tipo: string; mensagem: string; gravidade: string }[];
  refeicoes: RefeicaoAlimentarClinico[];
}

export interface HistoricoAlimentarClinico {
  paciente: { id: string; nome: string; email: string };
  periodo: { inicio: string; fim: string; dias: number };
  resumo: {
    totalRefeicoes: number;
    mediaCaloriasDia: number;
    mediaHidratosDia: number;
    mediaProteinaDia: number;
    mediaGorduraDia: number;
    mediaAcucaresDia: number;
    diasAcimaLimite: number;
    totalAlertas: number;
  };
  planoDisponivel: boolean;
  dias: DiaAlimentarClinico[];
  padroesObservados: string[];
}

export interface PontoAlimentarClinico {
  chave: string;
  label: string;
  labelCompleta: string;
  calorias: number;
  hidratos: number;
  refeicoes: number;
}

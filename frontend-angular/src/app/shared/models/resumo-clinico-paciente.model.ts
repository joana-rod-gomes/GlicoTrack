export interface ResumoClinicoPaciente {
  paciente: {
    id: string;
    nome: string;
    email: string;
    dataNascimento?: string;
    peso?: number;
    altura?: number;
    objetivoPrincipal?: string;
    insulinaRegular: boolean;
    medicoResponsavel: string;
    ultimoRegisto?: string;
  };
  periodo: { inicio: string; fim: string; dias: number };
  indicadores: {
    totalRefeicoes: number;
    mediaHidratosDia: number;
    mediaAcucaresDia: number;
    totalInsulina: number;
    totalAtividades: number;
    minutosAtividade: number;
    minutosAtividadeEquivalentes: number;
    caloriasMediasAtividade: number;
    alertasAtivos: number;
    diasComAlertas: number;
    diasComRegistos: number;
    planosAtivos: number;
    ultimaRefeicao?: string;
    ultimaInsulina?: string;
    ultimaAtividade?: string;
  };
  estadoGeral: { titulo: string; descricao: string };
  graficos: {
    hidratosPorDia: DadosGrafico[];
    atividadePorDia: DadosGrafico[];
    alertasPorTipo: { tipo: string; total: number }[];
  };
  alertasPrioritarios: AlertaPrioritario[];
  ultimosRegistos: UltimoRegistoClinico[];
  sugestoes: string[];
}

export interface DadosGrafico {
  data: string;
  valor: number;
}

export interface AlertaPrioritario {
  id: string;
  tipo: string;
  descricao: string;
  gravidade: string;
  dataHora: string;
}

export interface UltimoRegistoClinico {
  id: string;
  tipo: 'refeicao' | 'insulina' | 'atividade' | 'alerta';
  titulo: string;
  dataHora: string;
  resumo: string;
}

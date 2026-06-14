import { MedicoPaciente } from './medico-paciente.model';

export interface MedicoPacienteDetalhes extends MedicoPaciente {
  medicoResponsavel: string;
  estado: 'Com alertas ativos' | 'Sem alertas ativos';
  peso?: number;
  altura?: number;
  tipoDiabetes?: string;
  objetivoPrincipal?: string;
  tomaInsulinaRegularmente?: boolean;
}

export interface ResumoPaciente {
  refeicoesRegistadas: number;
  administracoesInsulina: number;
  atividadesFisicas: number;
  alertasAtivos: number;
  ultimaRefeicao?: string;
  ultimaInsulina?: string;
  ultimaAtividade?: string;
}

export interface AlertaPaciente {
  id: string;
  data: string;
  estado: 'Pendente' | 'Visto';
}

export interface ResumoAlertasDia {
  data: string;
  dataFormatada: string;
  totalAlertas: number;
  totalPendentes: number;
  temPendentes: boolean;
}

export interface RefeicaoPaciente {
  id: string;
  dataHora: string;
  tipo: string;
  hidratosCarbono: number;
  acucares: number;
  glicemiaAntesRefeicao?: number;
  observacoes: string;
  avaliacao: 'Adequada' | 'Moderada' | 'Não adequada' | 'Não avaliada';
}

export interface InsulinaPaciente {
  id: string;
  dataHora: string;
  tipo: string;
  dose: number;
  unidade: string;
  associadaRefeicao: string;
  observacoes: string;
}

export interface AtividadePaciente {
  id: string;
  dataHora: string;
  tipo: string;
  duracaoMinutos: number;
  intensidade: string;
  caloriasEstimadas: number;
  observacoes: string;
}

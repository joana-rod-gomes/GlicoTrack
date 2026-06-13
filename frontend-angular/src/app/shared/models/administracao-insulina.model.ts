export type TipoInsulina =
  | 'rapida'
  | 'curta_duracao'
  | 'intermedia'
  | 'longa_duracao'
  | 'mistura';

export interface AdministracaoInsulina {
  _id: string;
  pacienteId: string;
  dataHora: string;
  tipoInsulina: TipoInsulina;
  dose: number;
  unidade: string;
  associadaARefeicao: boolean;
  observacoes?: string;
  regular?: boolean;
}

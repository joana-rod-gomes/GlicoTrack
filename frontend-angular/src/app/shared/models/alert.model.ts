export interface DiabetesAlert {
  _id?: string;
  tipoAlerta: string;
  mensagem: string;
  gravidade: 'baixa' | 'media' | 'alta' | string;
  pacienteId?: string | { _id?: string; id?: string };
  dataHora?: string;
  visualizado?: boolean;
}

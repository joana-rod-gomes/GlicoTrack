export type TipoDadosExportacao = 'todos' | 'refeicoes' | 'insulina' | 'atividade' | 'alertas' | 'planos';

export interface PacienteExportacao {
  id: string;
  nome: string;
  email: string;
}

export interface GerarXmlPayload {
  pacienteId: string;
  dataInicio?: string;
  dataFim?: string;
  tipoDados: TipoDadosExportacao;
}

export interface GerarXmlResponse {
  xml: string;
  pacienteNome: string;
  tipoDados: TipoDadosExportacao;
  dataInicio: string;
  dataFim: string;
  dataGeracao: string;
  semDados: boolean;
}

export interface ValidarXmlResponse {
  valido: boolean;
  mensagens: string[];
}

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
  success: true;
  message: string;
  xml: string;
  pacienteNome: string;
  tipoDados: TipoDadosExportacao;
  dataInicio: string;
  dataFim: string;
  dataGeracao: string;
  validacaoXsd: true;
  semDados: boolean;
}

export interface ImportarFicheiroXmlResponse {
  sucesso: boolean;
  tipoResultado: 'sucesso' | 'parcial' | 'sem_novos_dados';
  mensagem: string;
  resumo: {
    refeicoesImportadas: number;
    administracoesInsulinaImportadas: number;
    atividadesImportadas: number;
    duplicadosIgnorados: number;
  };
}

export interface ImportarFicheiroXmlError {
  sucesso: false;
  tipoResultado?: 'xml_invalido';
  mensagem: string;
  erros?: string[];
}

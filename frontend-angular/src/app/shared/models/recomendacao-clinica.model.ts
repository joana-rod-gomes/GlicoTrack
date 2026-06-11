export interface RecomendacaoClinica {
  id: string;
  pacienteId: string;
  objetivo: string;
  limiteCaloriasDiarias?: number;
  limiteHidratosCarbonoDiarios?: number;
  limiteAcucaresDiarios?: number;
  recomendacoesGerais: string;
  observacoesClinicas: string;
  ativo: boolean;
  data: string;
}

export interface CriarRecomendacaoClinicaPayload {
  objetivo: string;
  limiteCaloriasDiarias?: number;
  limiteHidratosCarbonoDiarios?: number;
  limiteAcucaresDiarios?: number;
  recomendacoesGerais: string;
  observacoesClinicas: string;
  ativo: boolean;
}

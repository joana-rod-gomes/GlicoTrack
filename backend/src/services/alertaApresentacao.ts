const TITULOS_ALERTA: Record<string, string> = {
  excesso_acucar: 'Excesso de Açúcar',
  excesso_hidratos: 'Excesso de Hidratos',
  limite_diario_calorias: 'Limite diário de calorias ultrapassado',
  limite_diario_hidratos: 'Limite diário de hidratos ultrapassado',
  limite_diario_proteina: 'Limite diário de proteína ultrapassado',
  limite_diario_gordura: 'Limite diário de gordura ultrapassado',
  refeicao_inadequada: 'Refeição Inadequada',
  dose_insulina_nao_registada: 'Falta de registo de insulina',
  atividade_insuficiente: 'Atividade física insuficiente'
};

const MENSAGENS_ALERTA: Record<string, string> = {
  excesso_acucar: 'Foi registada uma refeição com teor elevado de açúcares. Este alerta é apenas informativo e não substitui avaliação clínica.',
  excesso_hidratos: 'Foi registada uma refeição com teor elevado de hidratos de carbono. Este alerta é apenas informativo e não substitui avaliação clínica.',
  refeicao_inadequada: 'A refeição incluiu vários alimentos com classificação nutricional vermelha. Este alerta é apenas informativo e não substitui avaliação clínica.'
};

const tituloAlerta = (tipo?: string) => TITULOS_ALERTA[String(tipo)] || String(tipo || '');

const mensagemAlerta = (tipo: string | undefined, mensagem?: string) =>
  MENSAGENS_ALERTA[String(tipo)] || String(mensagem || '');

module.exports = { MENSAGENS_ALERTA, TITULOS_ALERTA, mensagemAlerta, tituloAlerta };

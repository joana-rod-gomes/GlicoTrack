const TIPOS_ALERTA_EQUIVALENTES: Record<string, string> = {
  excesso_acucar: 'limite_diario_acucar',
  excesso_hidratos: 'limite_diario_hidratos'
};

const normalizarTipoAlerta = (tipo?: string) => {
  const tipoOriginal = String(tipo || '');
  return TIPOS_ALERTA_EQUIVALENTES[tipoOriginal] || tipoOriginal;
};

const tiposEquivalentes = (tipo?: string) => {
  const tipoNormalizado = normalizarTipoAlerta(tipo);
  return [...new Set([
    tipoNormalizado,
    ...Object.entries(TIPOS_ALERTA_EQUIVALENTES)
      .filter(([, normalizado]) => normalizado === tipoNormalizado)
      .map(([legado]) => legado)
  ])];
};

const TITULOS_ALERTA: Record<string, string> = {
  limite_diario_calorias: 'Limite diário de calorias ultrapassado',
  limite_diario_hidratos: 'Limite diário de hidratos ultrapassado',
  limite_diario_acucar: 'Limite diário de açúcar ultrapassado',
  limite_diario_proteina: 'Limite diário de proteína ultrapassado',
  limite_diario_gordura: 'Limite diário de gordura ultrapassado',
  refeicao_inadequada: 'Refeição inadequada',
  dose_insulina_nao_registada: 'Falta de registo de insulina',
  atividade_insuficiente: 'Atividade física insuficiente'
};

const MENSAGENS_ALERTA: Record<string, string> = {
  limite_diario_acucar: 'Foi registada uma refeição com teor elevado de açúcares. Este alerta é apenas informativo e não substitui avaliação clínica.',
  limite_diario_hidratos: 'Foi registada uma refeição com teor elevado de hidratos de carbono. Este alerta é apenas informativo e não substitui avaliação clínica.',
  refeicao_inadequada: 'A refeição incluiu vários alimentos com classificação nutricional vermelha. Este alerta é apenas informativo e não substitui avaliação clínica.'
};

const tituloAlerta = (tipo?: string) => {
  const tipoNormalizado = normalizarTipoAlerta(tipo);
  return TITULOS_ALERTA[tipoNormalizado] || tipoNormalizado;
};

const mensagemAlerta = (tipo: string | undefined, mensagem?: string) => {
  const tipoOriginal = String(tipo || '');
  if (TIPOS_ALERTA_EQUIVALENTES[tipoOriginal]) {
    return MENSAGENS_ALERTA[normalizarTipoAlerta(tipoOriginal)] || String(mensagem || '');
  }
  return String(mensagem || MENSAGENS_ALERTA[tipoOriginal] || '');
};

module.exports = {
  MENSAGENS_ALERTA,
  TITULOS_ALERTA,
  mensagemAlerta,
  normalizarTipoAlerta,
  tiposEquivalentes,
  tituloAlerta
};

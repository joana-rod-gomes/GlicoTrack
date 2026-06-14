const TIPOS_EQUIVALENTES: Record<string, string> = {
  excesso_acucar: 'limite_diario_acucar',
  excesso_hidratos: 'limite_diario_hidratos'
};

const TITULOS_ALERTA: Record<string, string> = {
  limite_diario_calorias: 'Limite diário de calorias ultrapassado',
  limite_diario_hidratos: 'Limite diário de hidratos ultrapassado',
  limite_diario_acucar: 'Limite diário de açúcar ultrapassado',
  limite_diario_proteina: 'Limite diário de proteína ultrapassado',
  limite_diario_gordura: 'Limite diário de gordura ultrapassado',
  refeicao_inadequada: 'Refeição inadequada',
  atividade_insuficiente: 'Atividade física insuficiente',
  dose_insulina_nao_registada: 'Falta de registo de insulina'
};

export const normalizarTipoAlerta = (tipo: string): string => TIPOS_EQUIVALENTES[tipo] ?? tipo;

export const formatarTipoAlerta = (tipo: string): string => {
  const tipoNormalizado = normalizarTipoAlerta(tipo);
  return TITULOS_ALERTA[tipoNormalizado] ?? tipoNormalizado;
};

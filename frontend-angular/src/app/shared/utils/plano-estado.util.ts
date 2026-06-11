const estadosConhecidos = new Set(['por_iniciar', 'ativo', 'finalizado', 'suspenso']);

export function classeEstadoPlano(estado: string): string {
  const normalizado = String(estado || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '_');

  return `plan-state plan-state-${estadosConhecidos.has(normalizado) ? normalizado : 'por_iniciar'}`;
}

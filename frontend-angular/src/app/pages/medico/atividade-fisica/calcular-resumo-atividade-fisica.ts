import {
  AtividadeFisicaPaciente,
  DistribuicaoAtividade,
  ResumoAtividadeFisica
} from '../../../shared/models/atividade-fisica.model';

const OBJETIVO_SEMANAL = 150;

const distribuicao = (valores: string[]): DistribuicaoAtividade[] => {
  const totais = new Map<string, number>();
  valores.filter(Boolean).forEach((valor) => totais.set(valor, (totais.get(valor) || 0) + 1));
  const total = valores.length || 1;
  return [...totais.entries()]
    .map(([label, quantidade]) => ({ label, total: quantidade, percentagem: (quantidade / total) * 100 }))
    .sort((a, b) => b.total - a.total);
};

const seriePorDia = (
  atividades: AtividadeFisicaPaciente[],
  campo: 'duracaoMinutos' | 'caloriasEstimadas'
): DistribuicaoAtividade[] => {
  const totais = new Map<string, number>();
  atividades.forEach((atividade) => {
    const data = new Date(atividade.dataHora);
    if (Number.isNaN(data.getTime())) return;
    const chave = data.toISOString().slice(0, 10);
    totais.set(chave, (totais.get(chave) || 0) + Number(atividade[campo] || 0));
  });
  const maximo = Math.max(...totais.values(), 1);
  return [...totais.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([data, total]) => ({
    label: data,
    total,
    percentagem: Math.max(4, (total / maximo) * 100)
  }));
};

const temVariosDiasSeguidosSemAtividade = (atividades: AtividadeFisicaPaciente[]): boolean => {
  const dias = new Set(atividades.map((item) => {
    const data = new Date(item.dataHora);
    return Number.isNaN(data.getTime()) ? '' : data.toISOString().slice(0, 10);
  }).filter(Boolean));
  let consecutivos = 0;
  for (let atraso = 0; atraso < 7; atraso += 1) {
    const data = new Date();
    data.setHours(12, 0, 0, 0);
    data.setDate(data.getDate() - atraso);
    consecutivos = dias.has(data.toISOString().slice(0, 10)) ? 0 : consecutivos + 1;
    if (consecutivos >= 3) return true;
  }
  return false;
};

export const calcularResumoAtividadeFisica = (
  atividadesRecebidas: AtividadeFisicaPaciente[]
): ResumoAtividadeFisica => {
  const atividades = atividadesRecebidas.filter((item) => {
    const data = new Date(item.dataHora);
    return !Number.isNaN(data.getTime());
  });
  const totalMinutos = atividades.reduce((total, item) => total + Math.max(0, Number(item.duracaoMinutos || 0)), 0);
  const totalCalorias = atividades.reduce((total, item) => total + Math.max(0, Number(item.caloriasEstimadas || 0)), 0);
  const agora = Date.now();
  const minutosSemana = atividades
    .filter((item) => agora - new Date(item.dataHora).getTime() <= 7 * 24 * 60 * 60 * 1000)
    .reduce((total, item) => total + Math.max(0, Number(item.duracaoMinutos || 0)), 0);
  const tipos = distribuicao(atividades.map((item) => item.tipoAtividade || 'Outra atividade'));
  const intensidades = distribuicao(atividades.map((item) => item.intensidade || 'não registada'));

  let nivelAtividade = 'Sem atividade registada';
  let descricaoNivel = 'Não existem minutos de atividade física registados nos últimos 7 dias.';
  let recomendacao = 'Não existem atividades físicas registadas neste período. Recomenda-se incentivar o início gradual de atividade ligeira, como caminhadas curtas, caso não existam contraindicações clínicas.';

  if (minutosSemana >= 300) {
    nivelAtividade = 'Muito ativo';
    descricaoNivel = 'O paciente apresenta um nível elevado de atividade física registada.';
    recomendacao = 'O paciente apresenta um nível elevado de atividade física registada. Recomenda-se manter o equilíbrio entre atividade, recuperação e segurança, especialmente se existirem sintomas ou limitações.';
  } else if (minutosSemana >= 150) {
    nivelAtividade = 'Ativo';
    descricaoNivel = 'O paciente atinge o objetivo geral de atividade física semanal.';
    recomendacao = 'O paciente atinge o objetivo geral de atividade física semanal. Recomenda-se manter a regularidade e diversificar a atividade, incluindo exercícios de força se clinicamente adequado.';
  } else if (minutosSemana >= 90) {
    nivelAtividade = 'Abaixo do recomendado';
    descricaoNivel = 'Existe atividade registada, ainda abaixo do objetivo geral semanal.';
    recomendacao = 'O paciente já apresenta alguma atividade física, mas ainda abaixo do objetivo geral de 150 minutos semanais. Pode ser adequado reforçar a regularidade e distribuir a atividade ao longo da semana.';
  } else if (minutosSemana > 0) {
    nivelAtividade = 'Muito pouco ativo';
    descricaoNivel = 'O paciente apresenta poucos minutos de atividade física registados.';
    recomendacao = 'O nível de atividade registado é muito reduzido. Pode ser adequado aumentar gradualmente a frequência semanal, por exemplo com caminhadas de curta duração, de acordo com a tolerância do paciente.';
  }

  const recomendacoes = [recomendacao];
  if (intensidades[0]?.label === 'alta') {
    recomendacoes.push('Existe predominância de atividades de intensidade alta. Deve ser considerado o equilíbrio com dias de recuperação e intensidade moderada, conforme tolerância e orientação clínica.');
  }
  if (intensidades.length === 1 && intensidades[0]?.label === 'baixa') {
    recomendacoes.push('A atividade registada é predominantemente ligeira. Se clinicamente adequado, pode ser considerada progressão gradual para intensidade moderada.');
  }
  if (temVariosDiasSeguidosSemAtividade(atividades)) {
    recomendacoes.push('Existem vários dias sem atividade registada. Pode ser útil incentivar maior regularidade semanal, mesmo com sessões curtas.');
  }
  recomendacoes.push('Estas indicações são gerais e devem ser ajustadas à condição clínica, tolerância, sintomas e eventuais contraindicações do paciente.');

  return {
    totalAtividades: atividades.length,
    totalMinutos,
    totalCalorias,
    mediaDuracao: atividades.length ? totalMinutos / atividades.length : 0,
    atividadeMaisFrequente: tipos[0]?.label || 'Sem registos',
    intensidadePredominante: intensidades[0]?.label || 'Sem registos',
    minutosSemana,
    percentagemObjetivoSemanal: Math.min(100, (minutosSemana / OBJETIVO_SEMANAL) * 100),
    nivelAtividade,
    descricaoNivel,
    recomendacoes,
    minutosPorDia: seriePorDia(atividades, 'duracaoMinutos'),
    caloriasPorDia: seriePorDia(atividades, 'caloriasEstimadas'),
    distribuicaoPorIntensidade: intensidades,
    distribuicaoPorTipoAtividade: tipos
  };
};

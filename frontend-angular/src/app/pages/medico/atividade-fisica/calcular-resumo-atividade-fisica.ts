import {
  AtividadeFisicaPaciente,
  DistribuicaoAtividade,
  ResumoAtividadeFisica
} from '../../../shared/models/atividade-fisica.model';
import {
  OBJETIVO_MODERADA_MIN_SEMANAL,
  minutosEquivalentesModerados
} from '../../../shared/utils/atividade-fisica-recomendacoes';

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
  const minutosEquivalentes = atividades.reduce(
    (total, item) => total + minutosEquivalentesModerados(item.duracaoMinutos, item.intensidade),
    0
  );
  const totalCalorias = atividades.reduce((total, item) => total + Math.max(0, Number(item.caloriasEstimadas || 0)), 0);
  const minutosSemana = minutosEquivalentes;
  const tipos = distribuicao(atividades.map((item) => item.tipoAtividade || 'Outra atividade'));
  const intensidades = distribuicao(atividades.map((item) => item.intensidade || 'não registada'));

  let nivelAtividade = 'Sem atividade registada';
  let descricaoNivel = 'Não existem minutos de atividade física registados no período selecionado.';
  let recomendacao = 'Não existem atividades físicas registadas neste período. Recomenda-se incentivar o início gradual de atividade ligeira, como caminhadas curtas, caso não existam contraindicações clínicas.';

  if (minutosSemana >= OBJETIVO_MODERADA_MIN_SEMANAL) {
    nivelAtividade = 'Ativo';
    descricaoNivel = `O paciente atinge o mínimo semanal recomendado de ${OBJETIVO_MODERADA_MIN_SEMANAL} minutos de atividade.`;
    recomendacao = 'O paciente atinge o mínimo geral recomendado. Recomenda-se manter a regularidade e diversificar a atividade, incluindo exercícios de força se clinicamente adequado.';
  } else if (minutosSemana >= 100) {
    nivelAtividade = 'Moderadamente ativo';
    descricaoNivel = 'O paciente apresenta entre 100 e 149 minutos de atividade física no período selecionado.';
    recomendacao = `O paciente apresenta um nível moderado de atividade física. Pode ser adequado reforçar a regularidade para atingir o mínimo de ${OBJETIVO_MODERADA_MIN_SEMANAL} minutos de atividade, de acordo com a tolerância do paciente.`;
  } else if (minutosSemana >= 50) {
    nivelAtividade = 'Pouco ativo';
    descricaoNivel = 'O paciente apresenta entre 50 e 99 minutos de atividade física no período selecionado.';
    recomendacao = `O paciente apresenta alguma atividade física, ainda abaixo do mínimo de ${OBJETIVO_MODERADA_MIN_SEMANAL} minutos de atividade. Pode ser adequado aumentar gradualmente a duração ou frequência.`;
  } else if (minutosSemana > 0) {
    nivelAtividade = 'Muito pouco ativo';
    descricaoNivel = 'O paciente apresenta entre 1 e 49 minutos de atividade física no período selecionado.';
    recomendacao = 'O nível de atividade registado é muito reduzido. Pode ser adequado aumentar gradualmente a frequência, por exemplo com caminhadas de curta duração, de acordo com a tolerância do paciente.';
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
    minutosEquivalentes,
    totalCalorias,
    mediaDuracao: atividades.length ? totalMinutos / atividades.length : 0,
    atividadeMaisFrequente: tipos[0]?.label || 'Sem registos',
    intensidadePredominante: intensidades[0]?.label || 'Sem registos',
    minutosSemana,
    percentagemObjetivoSemanal: Math.min(100, (minutosSemana / OBJETIVO_MODERADA_MIN_SEMANAL) * 100),
    nivelAtividade,
    descricaoNivel,
    recomendacoes,
    minutosPorDia: seriePorDia(atividades, 'duracaoMinutos'),
    caloriasPorDia: seriePorDia(atividades, 'caloriasEstimadas'),
    distribuicaoPorIntensidade: intensidades,
    distribuicaoPorTipoAtividade: tipos
  };
};

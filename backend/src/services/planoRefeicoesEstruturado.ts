const { calcularRefeicao } = require('./mealNutrition.service');

const DIAS = ['segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado', 'domingo'];
const DIAS_POR_INDICE_UTC = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];
const totaisVazios = () => ({ proteina: 0, hidratos: 0, acucares: 0, fibra: 0, gordura: 0, calorias: 0 });
const arredondar = (valor: number) => Math.round(valor * 100) / 100;
const dateKey = (value: Date | string) => new Date(value).toISOString().slice(0, 10);

const somarTotais = (valores: any[]) => Object.fromEntries(Object.keys(totaisVazios()).map((campo) => [
  campo,
  arredondar(valores.reduce((soma, valor) => soma + (Number(valor?.[campo]) || 0), 0))
]));

const avaliacaoRefeicao = (itens: any[]) => {
  const vermelhos = itens.filter((item) => item.classificacaoDiabetes === 'vermelho').length;
  const amarelos = itens.filter((item) => item.classificacaoDiabetes === 'amarelo').length;
  if (vermelhos >= 2 || vermelhos >= Math.ceil(itens.length / 2)) return 'nao_adequado';
  if (vermelhos || amarelos) return 'moderado';
  return 'adequado';
};

const normalizarItemAlimento = async (item: any) => {
  const alimentoId = String(item?.alimentoId || '');
  const quantidadeGramas = Number(item?.quantidadeGramas);
  if (!alimentoId || !Number.isFinite(quantidadeGramas) || quantidadeGramas <= 0 || quantidadeGramas > 5000) {
    throw new Error('Cada alimento deve existir na base de dados e ter quantidade entre 0,1 g e 5000 g.');
  }
  const calculada = await calcularRefeicao([{ alimentoId, quantidadeGramas }]);
  const alimento = calculada.alimentos[0];
  return {
    alimentoId: alimento.alimentoId,
    nomeAlimento: alimento.nome,
    quantidadeGramas,
    categoria: String(item?.categoria || alimento.nome).trim(),
    descricao: alimento.nome,
    quantidade: `${quantidadeGramas} g`,
    proteina: alimento.proteina,
    hidratos: alimento.hidratosCarbono,
    acucares: alimento.acucares,
    fibra: alimento.fibra,
    gordura: alimento.lipidios,
    calorias: alimento.energiaKcal,
    classificacaoDiabetes: alimento.classificacaoDiabetes
  };
};

const normalizarRefeicao = async (refeicao: any) => {
  const tipo = String(refeicao?.tipo || '').trim();
  const nome = String(refeicao?.nome || '').trim();
  if (!tipo || !nome || !Array.isArray(refeicao?.itens) || !refeicao.itens.length) {
    throw new Error('Cada refeição deve ter nome, tipo e pelo menos um alimento.');
  }
  const itens = await Promise.all(refeicao.itens.map(normalizarItemAlimento));
  return {
    tipo,
    nome,
    horaSugerida: String(refeicao?.horaSugerida || '').trim(),
    observacoes: String(refeicao?.observacoes || '').trim(),
    itens,
    totais: somarTotais(itens),
    avaliacao: avaliacaoRefeicao(itens)
  };
};

const normalizarRefeicoesPlano = async (value: unknown) => {
  if (!Array.isArray(value) || !value.length) throw new Error('O plano deve ter pelo menos uma refeição.');
  return Promise.all(value.map(normalizarRefeicao));
};

const normalizarDiasPlano = async (value: unknown) => {
  if (!Array.isArray(value) || !value.length) throw new Error('O plano semanal deve ter pelo menos um dia.');
  const usados = new Set<string>();
  return Promise.all(value.map(async (dia: any) => {
    const diaSemana = String(dia?.diaSemana || '').trim();
    if (!DIAS.includes(diaSemana) || usados.has(diaSemana)) throw new Error('Os dias do plano devem ser válidos e não repetidos.');
    usados.add(diaSemana);
    const refeicoes = await normalizarRefeicoesPlano(dia?.refeicoes);
    return {
      diaSemana,
      ...(dia?.data ? { data: dia.data } : {}),
      refeicoes,
      totaisDia: somarTotais(refeicoes.map((refeicao) => refeicao.totais))
    };
  }));
};

const calcularTotaisPlano = (refeicoes: any[]) => somarTotais((refeicoes || []).map((refeicao) =>
  refeicao.totais && Object.values(refeicao.totais).some((valor) => Number(valor) > 0)
    ? refeicao.totais
    : somarTotais(refeicao.itens || [])
));
const calcularTotaisDias = (dias: any[]) => somarTotais((dias || []).map((dia) => dia.totaisDia));
const temTotais = (totais: any) => Object.values(totais || {}).some((valor) => Number(valor) > 0);

const getPlanoEmVigorNaData = (planos: any[], data: Date | string) => {
  const chave = dateKey(data);
  return (planos || []).find((plano: any) =>
    !plano?.suspenso
    && chave >= dateKey(plano.dataInicio)
    && chave <= dateKey(plano.dataFim)
  ) || null;
};

const getDiaPlanoNaData = (plano: any, data: Date | string) => {
  const dias = plano?.dias || [];
  if (!dias.length) return null;

  const chave = dateKey(data);
  const diaComData = dias.find((dia: any) => dia?.data && dateKey(dia.data) === chave);
  if (diaComData) return diaComData;

  const diaSemana = DIAS_POR_INDICE_UTC[new Date(`${chave}T12:00:00.000Z`).getUTCDay()];
  return dias.find((dia: any) => dia?.diaSemana === diaSemana) || null;
};

const getTotaisPlanoNaData = (plano: any, data: Date | string) => {
  const dia = getDiaPlanoNaData(plano, data);
  if (dia) {
    const totaisCalculados = calcularTotaisPlano(dia.refeicoes || []);
    const totaisGuardados = dia.totaisDia || {};
    const totais = somarTotais([temTotais(totaisCalculados) ? totaisCalculados : totaisGuardados]);
    return temTotais(totais) ? totais : null;
  }

  if ((plano?.dias || []).length) return null;
  if ((plano?.refeicoes || []).length) {
    const totais = calcularTotaisPlano(plano.refeicoes);
    return temTotais(totais) ? totais : null;
  }
  return null;
};

const caloriasRefeicao = (refeicao: any) => {
  const total = Number(refeicao?.totais?.calorias ?? refeicao?.totalCalorias);
  if (Number.isFinite(total) && total > 0) return total;
  return (refeicao?.itens || refeicao?.alimentos || []).reduce(
    (soma: number, item: any) => soma + (Number(item?.calorias ?? item?.energiaKcal) || 0),
    0
  );
};

const calcularMediaCaloriasPlano = (plano: any): number | null => {
  const diasValidos = (plano?.dias || []).map((dia: any) => {
    const totalDia = Number(dia?.totaisDia?.calorias ?? dia?.totalCalorias ?? dia?.caloriasTotais);
    if (Number.isFinite(totalDia) && totalDia > 0) return totalDia;
    const soma = (dia?.refeicoes || []).reduce((total: number, refeicao: any) => total + caloriasRefeicao(refeicao), 0);
    return soma > 0 ? soma : null;
  }).filter((valor: number | null): valor is number => valor !== null);

  if (diasValidos.length) return Math.round(diasValidos.reduce((soma: number, valor: number) => soma + valor, 0) / diasValidos.length);

  const totalLegado = (plano?.refeicoes || []).reduce(
    (total: number, refeicao: any) => total + caloriasRefeicao(refeicao),
    0
  );
  if (totalLegado > 0) return Math.round(totalLegado);

  const totalPlano = Number(plano?.totais?.calorias ?? plano?.totalCalorias);
  return Number.isFinite(totalPlano) && totalPlano > 0 ? Math.round(totalPlano) : null;
};

module.exports = {
  DIAS,
  normalizarRefeicoesPlano,
  normalizarDiasPlano,
  calcularTotaisPlano,
  calcularTotaisDias,
  getPlanoEmVigorNaData,
  getDiaPlanoNaData,
  getTotaisPlanoNaData,
  calcularMediaCaloriasPlano,
  somarTotais
};

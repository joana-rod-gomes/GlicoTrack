const Alerta = require('../models/alerta');
const PlanoRefeicoes = require('../models/planoRefeicoes');
const Refeicao = require('../models/refeicoes');
const { getTotaisPlanoNaData } = require('./planoRefeicoesEstruturado');
const { lisbonDateKey, lisbonDayInterval } = require('../utils/lisbonDate');
const { tiposEquivalentes } = require('./alertaApresentacao');
const {
  arredondarTotais,
  mapRefeicaoHistorico,
  somarTotais,
  totaisVazios
} = require('./historicoAlimentar');

const tiposAlertaPlanoDiario = [
  'limite_diario_calorias',
  'limite_diario_hidratos',
  'limite_diario_proteina',
  'limite_diario_gordura'
];

const limites = [
  { campo: 'calorias', tipoAlerta: 'limite_diario_calorias', nome: 'calorias', unidade: 'kcal' },
  { campo: 'hidratos', tipoAlerta: 'limite_diario_hidratos', nome: 'hidratos de carbono', unidade: 'g' },
  { campo: 'proteina', tipoAlerta: 'limite_diario_proteina', nome: 'proteína', unidade: 'g' },
  { campo: 'gordura', tipoAlerta: 'limite_diario_gordura', nome: 'gordura', unidade: 'g' }
];

const sincronizarAlertasPlanoDiario = async (pacienteId: string, value?: Date | string) => {
  const dataReferencia = lisbonDateKey(value);
  const { inicio, fim } = lisbonDayInterval(dataReferencia);
  const plano = await PlanoRefeicoes.findOne({
    pacienteId,
    suspenso: { $ne: true },
    dataInicio: { $lte: inicio },
    dataFim: { $gte: inicio }
  }).sort({ dataInicio: -1, createdAt: -1 });

  const filtroDia = {
    pacienteId,
    tipoAlerta: { $in: tiposAlertaPlanoDiario },
    dataReferencia
  };

  if (!plano) {
    await Alerta.deleteMany(filtroDia);
    return [];
  }

  const refeicoes = await Refeicao.find({
    pacienteId,
    dataHora: { $gte: inicio, $lt: fim }
  }).populate('alimentos.alimentoId');
  const totaisDia = arredondarTotais(refeicoes
    .map((refeicao: any) => mapRefeicaoHistorico(refeicao, refeicao.tipoRefeicao))
    .reduce((total: any, refeicao: any) => somarTotais(total, refeicao.totais), totaisVazios()));
  const metasPlano = getTotaisPlanoNaData(plano, dataReferencia);
  if (!metasPlano) {
    await Alerta.deleteMany(filtroDia);
    return [];
  }
  const metas = arredondarTotais(metasPlano);
  const excessos = limites
    .map((limite) => ({
      ...limite,
      valorConsumido: Number(totaisDia[limite.campo]) || 0,
      limiteDefinido: Number(metas[limite.campo]) || 0
    }))
    .filter((limite) => limite.limiteDefinido > 0 && limite.valorConsumido > limite.limiteDefinido);

  const tiposExcedidos = excessos.map((excesso) => excesso.tipoAlerta);
  await Alerta.deleteMany({
    ...filtroDia,
    ...(tiposExcedidos.length ? { tipoAlerta: { $in: tiposAlertaPlanoDiario.filter((tipo) => !tiposExcedidos.includes(tipo)) } } : {})
  });

  const alertas = [];
  for (const excesso of excessos) {
    const mensagem = `Limite diário de ${excesso.nome} ultrapassado: ${excesso.valorConsumido} ${excesso.unidade} consumidos de ${excesso.limiteDefinido} ${excesso.unidade} definidos no plano. Este alerta é apenas informativo e não substitui avaliação clínica.`;
    const alertaEquivalente = await Alerta.findOne({
      pacienteId,
      tipoAlerta: { $in: tiposEquivalentes(excesso.tipoAlerta) },
      $or: [
        { dataReferencia },
        { dataReferencia: { $exists: false }, dataHora: { $gte: inicio, $lt: fim } }
      ]
    });
    const alerta = await Alerta.findOneAndUpdate(
      alertaEquivalente ? { _id: alertaEquivalente._id } : {
        pacienteId,
        tipoAlerta: excesso.tipoAlerta,
        dataReferencia
      },
      {
        $set: {
          mensagem,
          gravidade: 'media',
          valorConsumido: excesso.valorConsumido,
          limiteDefinido: excesso.limiteDefinido,
          dataReferencia
        },
        $setOnInsert: {
          pacienteId,
          tipoAlerta: excesso.tipoAlerta,
          dataHora: inicio,
          visualizado: false
        }
      },
      { new: true, runValidators: true, upsert: true }
    );
    alertas.push(alerta);
  }

  return alertas;
};

module.exports = { sincronizarAlertasPlanoDiario, tiposAlertaPlanoDiario };

const Alerta = require('../models/alerta');
const Paciente = require('../models/paciente');
const Refeicao = require('../models/refeicoes');
const InsulinaAdministracao = require('../models/insulinaAdministracao');
const AtividadeFisica = require('../models/atividadeFisica');
const AvaliacaoNutricional = require('../models/avaliacaoNutricional');
const { sincronizarAlertasPlanoDiario } = require('./alertasPlanoDiario');
const { lisbonDateKey, lisbonDayInterval } = require('../utils/lisbonDate');

const startOfDay = (value?: Date | string) => {
  const date = value ? new Date(value) : new Date();
  date.setHours(0, 0, 0, 0);
  return date;
};

const endOfDay = (value?: Date | string) => {
  const date = value ? new Date(value) : new Date();
  date.setHours(23, 59, 59, 999);
  return date;
};

const createAlertIfNotExists = async ({
  pacienteId,
  tipoAlerta,
  mensagem,
  gravidade,
  dataHora
}: any) => {
  const dataReferencia = lisbonDateKey(dataHora);
  const { inicio, fim } = lisbonDayInterval(dataReferencia);

  const existingAlert = await Alerta.findOne({
    pacienteId,
    tipoAlerta,
    $or: [
      { dataReferencia },
      { dataReferencia: { $exists: false }, dataHora: { $gte: inicio, $lt: fim } }
    ]
  });

  if (existingAlert) {
    return null;
  }

  return Alerta.findOneAndUpdate(
    { pacienteId, tipoAlerta, dataReferencia },
    {
      $setOnInsert: {
        pacienteId,
        tipoAlerta,
        mensagem,
        gravidade,
        dataReferencia,
        dataHora: dataHora || new Date(),
        visualizado: false
      }
    },
    { new: true, runValidators: true, upsert: true }
  );
};

const generateMealAlerts = async (refeicao: any) => {
  const createdAlerts = [];
  const pacienteId = refeicao.pacienteId;
  const dataHora = refeicao.dataHora || new Date();

  if (refeicao.totalAcucares !== undefined && refeicao.totalAcucares > 25) {
    const alerta = await createAlertIfNotExists({
      pacienteId,
      tipoAlerta: 'excesso_acucar',
      mensagem: 'Foi registada uma refeição com teor elevado de açúcares. Este alerta é apenas informativo e não substitui avaliação clínica.',
      gravidade: 'media',
      dataHora
    });

    if (alerta) {
      createdAlerts.push(alerta);
    }
  }

  if (refeicao.totalHidratosCarbono !== undefined && refeicao.totalHidratosCarbono > 80) {
    const alerta = await createAlertIfNotExists({
      pacienteId,
      tipoAlerta: 'excesso_hidratos',
      mensagem: 'Foi registada uma refeição com teor elevado de hidratos de carbono. Este alerta é apenas informativo e não substitui avaliação clínica.',
      gravidade: 'media',
      dataHora
    });

    if (alerta) {
      createdAlerts.push(alerta);
    }
  }

  if (refeicao.classificacao === 'vermelho') {
    const alerta = await createAlertIfNotExists({
      pacienteId,
      tipoAlerta: 'refeicao_inadequada',
      mensagem: 'A refeição inclui vários alimentos com classificação nutricional vermelha. Este alerta é apenas informativo e não substitui avaliação clínica.',
      gravidade: 'alta',
      dataHora
    });

    if (alerta) {
      createdAlerts.push(alerta);
    }
  }

  return createdAlerts;
};

const generateDailyPatientAlerts = async (pacienteId: string, dateValue?: string) => {
  const dayStart = startOfDay(dateValue);
  const dayEnd = endOfDay(dateValue);
  const createdAlerts = [];

  const paciente = await Paciente.findById(pacienteId);

  if (!paciente) {
    throw new Error('Paciente nao encontrado');
  }

  const refeicoes = await Refeicao.find({
    pacienteId,
    dataHora: { $gte: dayStart, $lte: dayEnd }
  });

  for (const refeicao of refeicoes) {
    const mealAlerts = await generateMealAlerts(refeicao);
    createdAlerts.push(...mealAlerts);
  }

  const avaliacoesVermelhas = await AvaliacaoNutricional.find({
    pacienteId,
    classificacao: 'vermelho',
    dataHora: { $gte: dayStart, $lte: dayEnd }
  });

  if (avaliacoesVermelhas.length > 0) {
    const alerta = await createAlertIfNotExists({
      pacienteId,
      tipoAlerta: 'refeicao_inadequada',
      mensagem: 'Existe avaliacao nutricional vermelha neste dia.',
      gravidade: 'alta',
      dataHora: dayStart
    });

    if (alerta) {
      createdAlerts.push(alerta);
    }
  }

  if (paciente.tomaInsulinaRegularmente) {
    const insulinaNoDia = await InsulinaAdministracao.findOne({
      pacienteId,
      dataHora: { $gte: dayStart, $lte: dayEnd }
    });

    if (!insulinaNoDia) {
      const alerta = await createAlertIfNotExists({
        pacienteId,
        tipoAlerta: 'dose_insulina_nao_registada',
        mensagem: 'Paciente toma insulina regularmente, mas nao tem registo de insulina neste dia.',
        gravidade: 'alta',
        dataHora: dayStart
      });

      if (alerta) {
        createdAlerts.push(alerta);
      }
    }
  }

  const atividadeNoDia = await AtividadeFisica.findOne({
    pacienteId,
    dataHora: { $gte: dayStart, $lte: dayEnd }
  });

  if (!atividadeNoDia) {
    const alerta = await createAlertIfNotExists({
      pacienteId,
      tipoAlerta: 'atividade_insuficiente',
      mensagem: 'Nao existe registo de atividade fisica neste dia.',
      gravidade: 'baixa',
      dataHora: dayStart
    });

    if (alerta) {
      createdAlerts.push(alerta);
    }
  }

  await sincronizarAlertasPlanoDiario(pacienteId, dayStart);

  return createdAlerts;
};

module.exports = {
  createAlertIfNotExists,
  generateMealAlerts,
  generateDailyPatientAlerts
};

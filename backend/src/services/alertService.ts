const Alerta = require('../models/alerta');
const Paciente = require('../models/paciente');
const Refeicao = require('../models/refeicoes');
const InsulinaAdministracao = require('../models/insulinaAdministracao');
const AtividadeFisica = require('../models/atividadeFisica');
const PlanoRefeicoes = require('../models/planoRefeicoes');
const AvaliacaoNutricional = require('../models/avaliacaoNutricional');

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
  const dayStart = startOfDay(dataHora);
  const dayEnd = endOfDay(dataHora);

  const existingAlert = await Alerta.findOne({
    pacienteId,
    tipoAlerta,
    dataHora: {
      $gte: dayStart,
      $lte: dayEnd
    }
  });

  if (existingAlert) {
    return null;
  }

  const alerta = new Alerta({
    pacienteId,
    tipoAlerta,
    mensagem,
    gravidade,
    dataHora: dataHora || new Date()
  });

  await alerta.save();
  return alerta;
};

const generateMealAlerts = async (refeicao: any) => {
  const createdAlerts = [];
  const pacienteId = refeicao.pacienteId;
  const dataHora = refeicao.dataHora || new Date();

  if (refeicao.totalAcucares !== undefined && refeicao.totalAcucares > 25) {
    const alerta = await createAlertIfNotExists({
      pacienteId,
      tipoAlerta: 'excesso_acucar',
      mensagem: 'Consumo elevado de acucares registado numa refeicao.',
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
      mensagem: 'Consumo elevado de hidratos de carbono registado numa refeicao.',
      gravidade: 'media',
      dataHora
    });

    if (alerta) {
      createdAlerts.push(alerta);
    }
  }

  if (refeicao.classificacao === 'vermelho' || refeicao.avaliacaoGlobal === 'nao_adequado') {
    const alerta = await createAlertIfNotExists({
      pacienteId,
      tipoAlerta: 'refeicao_inadequada',
      mensagem: 'Foi registada uma refeicao classificada como inadequada.',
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

  const planosNaoAdequados = await PlanoRefeicoes.find({
    pacienteId,
    avaliacaoGlobal: 'nao_adequado',
    updatedAt: { $gte: dayStart, $lte: dayEnd }
  });

  if (planosNaoAdequados.length > 0) {
    const alerta = await createAlertIfNotExists({
      pacienteId,
      tipoAlerta: 'refeicao_inadequada',
      mensagem: 'Existe plano de refeicoes avaliado como nao adequado.',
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

  return createdAlerts;
};

module.exports = {
  createAlertIfNotExists,
  generateMealAlerts,
  generateDailyPatientAlerts
};

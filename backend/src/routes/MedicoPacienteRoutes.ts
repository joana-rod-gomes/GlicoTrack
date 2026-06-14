import express = require('express');
import path = require('path');
import mongoose = require('mongoose');

const router = express.Router();

const Paciente = require('../models/paciente');
const Refeicao = require('../models/refeicoes');
const InsulinaAdministracao = require('../models/insulinaAdministracao');
const AtividadeFisica = require('../models/atividadeFisica');
const Alerta = require('../models/alerta');
const PlanoRefeicoes = require('../models/planoRefeicoes');
const AvaliacaoNutricional = require('../models/avaliacaoNutricional');
const {
  normalizarDiasPlano,
  calcularTotaisPlano,
  calcularTotaisDias,
  getPlanoEmVigorNaData,
  getTotaisPlanoNaData,
  calcularMediaCaloriasPlano
} = require('../services/planoRefeicoesEstruturado');
const { calcularEstadoPlano, estadoPlanoLabel, validarDatasPlano } = require('../services/planoRefeicoesEstado');
const {
  arredondarTotais,
  calcularEstatisticas,
  mapRefeicaoHistorico,
  somarTotais,
  totaisVazios
} = require('../services/historicoAlimentar');
const { sincronizarAlertasPlanoDiario } = require('../services/alertasPlanoDiario');
const { mensagemAlerta, tituloAlerta } = require('../services/alertaApresentacao');
const { lisbonDateKey, lisbonDayInterval } = require('../utils/lisbonDate');

const {
  verifyTokenByRole,
  canAccessPacienteId,
  getMedicoForUser
} = require('../middleware/auth');
const { buildPatientReportXml } = require('../xml/patientReportXml');
const { validateXmlAgainstPatientReportXsd } = require('../xml/validateXml');

const requireMedico = verifyTokenByRole(['medico']);

const label = (value: string | undefined) => {
  if (!value) return 'Não registado';

  return value
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
};

const avaliacaoLabel = (classificacao?: string) => {
  if (classificacao === 'verde') return 'Adequada';
  if (classificacao === 'vermelho') return 'Não adequada';
  if (classificacao === 'amarelo') return 'Moderada';
  return 'Não avaliada';
};

const gravidadeLabel = (gravidade?: string) => {
  if (gravidade === 'alta') return 'Crítico';
  if (gravidade === 'media') return 'Moderado';
  return 'Baixo';
};

const alertaLabel = (tipo?: string) => {
  const titulo = tituloAlerta(tipo);
  return titulo || label(tipo);
};

const getPaciente = async (pacienteId: string, user: any) => {
  const canAccess = await canAccessPacienteId(user, pacienteId);

  if (!canAccess) return null;

  return Paciente.findById(pacienteId)
    .populate('userId')
    .populate({
      path: 'medicoId',
      populate: { path: 'userId' }
    });
};

const getLatestRecordDate = async (pacienteId: string) => {
  const records = await Promise.all([
    Refeicao.findOne({ pacienteId }).sort({ dataHora: -1 }).select('dataHora'),
    InsulinaAdministracao.findOne({ pacienteId }).sort({ dataHora: -1 }).select('dataHora'),
    AtividadeFisica.findOne({ pacienteId }).sort({ dataHora: -1 }).select('dataHora')
  ]);

  return records
    .map((record: any) => record?.dataHora)
    .filter(Boolean)
    .sort((a: Date, b: Date) => b.getTime() - a.getTime())[0];
};

interface MetricasAlertasAtivos {
  alertasAtivos: number;
  diasComAlertas: number;
}

const getMetricasAlertasAtivos = async (pacienteIds: any[]): Promise<Map<string, MetricasAlertasAtivos>> => {
  if (!pacienteIds.length) return new Map();

  const resultados = await Alerta.aggregate([
    { $match: { pacienteId: { $in: pacienteIds }, visualizado: false } },
    {
      $project: {
        pacienteId: 1,
        dia: {
          $cond: [
            { $gt: [{ $strLenCP: { $ifNull: ['$dataReferencia', ''] } }, 0] },
            '$dataReferencia',
            {
              $dateToString: {
                format: '%Y-%m-%d',
                date: { $ifNull: ['$dataHora', '$createdAt'] },
                timezone: 'Europe/Lisbon'
              }
            }
          ]
        }
      }
    },
    { $group: { _id: { pacienteId: '$pacienteId', dia: '$dia' }, alertasNoDia: { $sum: 1 } } },
    {
      $group: {
        _id: '$_id.pacienteId',
        alertasAtivos: { $sum: '$alertasNoDia' },
        diasComAlertas: { $sum: 1 }
      }
    }
  ]);

  return new Map(resultados.map((resultado: any) => [
    String(resultado._id),
    {
      alertasAtivos: Number(resultado.alertasAtivos) || 0,
      diasComAlertas: Number(resultado.diasComAlertas) || 0
    }
  ]));
};

const mapPaciente = async (paciente: any, metricas?: MetricasAlertasAtivos) => {
  const metricasAlertas = metricas || (await getMetricasAlertasAtivos([paciente._id])).get(String(paciente._id))
    || { alertasAtivos: 0, diasComAlertas: 0 };
  const ultimoRegisto = await getLatestRecordDate(String(paciente._id));
  const user = paciente.userId || {};
  const medicoUser = paciente.medicoId?.userId || {};

  return {
    pacienteId: String(paciente._id),
    id: String(paciente._id),
    _id: String(paciente._id),
    nome: user.name || 'Nome não disponível',
    email: user.email || 'Email não disponível',
    dataNascimento: paciente.dataNascimento,
    peso: paciente.peso,
    altura: paciente.altura,
    objetivoPrincipal: paciente.objetivoPrincipal ? label(paciente.objetivoPrincipal) : undefined,
    tomaInsulinaRegularmente: paciente.tomaInsulinaRegularmente,
    alertasAtivos: metricasAlertas.alertasAtivos,
    diasComAlertas: metricasAlertas.diasComAlertas,
    ultimoRegisto,
    medicoResponsavel: medicoUser.name || 'Não atribuído',
    estado: metricasAlertas.diasComAlertas > 0 ? 'Com alertas ativos' : 'Sem alertas ativos'
  };
};

const getPlanoAtual = (pacienteId: string) => {
  return PlanoRefeicoes.findOne({ pacienteId })
    .sort({ dataInicio: -1 })
    .populate({
      path: 'refeicoesPlaneadas',
      populate: { path: 'alimentos.alimentoId' }
    });
};

const parseObservacoes = (value?: string) => {
  if (!value?.trim()) return [];

  return value.split('\n').filter(Boolean).map((line, index) => {
    const match = line.match(/^\[(.+?)\]\s(.*)$/);
    return {
      id: `observacao-${index}`,
      texto: match?.[2] || line,
      data: match?.[1] || ''
    };
  });
};

const escapeXml = (value: any) => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&apos;');

const nomesRefeicao: Record<string, string> = {
  pequeno_almoco: 'Pequeno-almoço',
  almoco: 'Almoço',
  lanche: 'Lanche',
  jantar: 'Jantar',
  ceia: 'Ceia'
};

const parseResumoClinicoPeriodo = (query: any) => {
  const agora = new Date();
  const fim = query.dataFim ? new Date(`${query.dataFim}T23:59:59.999Z`) : agora;
  let inicio: Date;

  if (query.dataInicio) {
    inicio = new Date(`${query.dataInicio}T00:00:00.000Z`);
  } else if (query.periodo === 'mes') {
    inicio = new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth(), 1));
  } else {
    const dias = query.periodo === '7' ? 7 : 30;
    inicio = new Date(fim);
    inicio.setUTCDate(inicio.getUTCDate() - dias + 1);
    inicio.setUTCHours(0, 0, 0, 0);
  }

  if (Number.isNaN(inicio.getTime()) || Number.isNaN(fim.getTime()) || inicio > fim) {
    throw new Error('Periodo invalido');
  }

  return { inicio, fim };
};

const dateKey = (value: Date | string) => new Date(value).toISOString().slice(0, 10);

const chartSeries = (values: Map<string, number>) => [...values.entries()]
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([data, valor]) => ({ data, valor: Math.round(valor * 10) / 10 }));

const minutosEquivalentesAtividade = (atividade: any) => {
  const minutos = Math.max(0, Number(atividade?.duracaoMinutos || 0));
  if (atividade?.intensidade === 'alta') return minutos * 2;
  if (atividade?.intensidade === 'moderada') return minutos;
  return 0;
};
const OBJETIVO_MODERADA_MIN_DIARIO = 21;
const OBJETIVO_MODERADA_MIN_SEMANAL = 150;
const objetivoMinimoAtividadePeriodo = (dias: number) => (
  dias === 7 ? OBJETIVO_MODERADA_MIN_SEMANAL : OBJETIVO_MODERADA_MIN_DIARIO * dias
);

const parseIntervaloAlimentar = (query: any) => {
  const inicioTexto = String(query.inicio || '');
  const fimTexto = String(query.fim || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(inicioTexto) || !/^\d{4}-\d{2}-\d{2}$/.test(fimTexto)) {
    throw new Error('As datas devem usar o formato YYYY-MM-DD.');
  }
  const inicio = new Date(`${inicioTexto}T00:00:00.000Z`);
  const fim = new Date(`${fimTexto}T23:59:59.999Z`);
  if (
    Number.isNaN(inicio.getTime())
    || Number.isNaN(fim.getTime())
    || dateKey(inicio) !== inicioTexto
    || dateKey(fim) !== fimTexto
    || inicio > fim
  ) {
    throw new Error('Intervalo de datas inválido.');
  }
  const dias = Math.floor((Date.UTC(fim.getUTCFullYear(), fim.getUTCMonth(), fim.getUTCDate())
    - Date.UTC(inicio.getUTCFullYear(), inicio.getUTCMonth(), inicio.getUTCDate())) / 86400000) + 1;
  if (dias > 370) throw new Error('O intervalo não pode exceder 370 dias.');
  return { inicio, fim, inicioTexto, fimTexto, dias };
};

const tiposAlertaAlimentar = [
  'excesso_acucar',
  'excesso_hidratos',
  'limite_diario_calorias',
  'limite_diario_hidratos',
  'limite_diario_acucar',
  'limite_diario_proteina',
  'limite_diario_gordura',
  'refeicao_inadequada'
];

const arredondar = (valor: number, casas = 1) => {
  const fator = 10 ** casas;
  return Math.round((Number(valor) || 0) * fator) / fator;
};

router.get('/', requireMedico, async (req, res) => {
  try {
    const medico = await getMedicoForUser((req as any).user.id);

    if (!medico) {
      return res.status(404).json({ error: 'Medico nao associado ao utilizador' });
    }

    const pacientes = await Paciente.find({ medicoId: medico._id })
      .populate('userId')
      .populate({
        path: 'medicoId',
        populate: { path: 'userId'}
      });
    const metricasAlertas = await getMetricasAlertasAtivos(pacientes.map((paciente: any) => paciente._id));

    return res.json(await Promise.all(pacientes.map((paciente: any) =>
      mapPaciente(paciente, metricasAlertas.get(String(paciente._id)) || { alertasAtivos: 0, diasComAlertas: 0 })
    )));
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

router.get('/:id/resumo', requireMedico, async (req, res) => {
  try {
    const paciente = await getPaciente(req.params.id, (req as any).user);
    if (!paciente) return res.status(404).json({ error: 'Paciente nao encontrado' });

    const [refeicoesRegistadas, administracoesInsulina, atividadesFisicas, alertasAtivos, ultimaRefeicao, ultimaInsulina, ultimaAtividade] = await Promise.all([
      Refeicao.countDocuments({ pacienteId: req.params.id }),
      InsulinaAdministracao.countDocuments({ pacienteId: req.params.id }),
      AtividadeFisica.countDocuments({ pacienteId: req.params.id }),
      Alerta.countDocuments({ pacienteId: req.params.id, visualizado: false }),
      Refeicao.findOne({ pacienteId: req.params.id }).sort({ dataHora: -1 }).select('dataHora'),
      InsulinaAdministracao.findOne({ pacienteId: req.params.id }).sort({ dataHora: -1 }).select('dataHora'),
      AtividadeFisica.findOne({ pacienteId: req.params.id }).sort({ dataHora: -1 }).select('dataHora')
    ]);

    return res.json({
      refeicoesRegistadas,
      administracoesInsulina,
      atividadesFisicas,
      alertasAtivos,
      ultimaRefeicao: ultimaRefeicao?.dataHora,
      ultimaInsulina: ultimaInsulina?.dataHora,
      ultimaAtividade: ultimaAtividade?.dataHora
    });
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

router.get('/:id/resumo-clinico', requireMedico, async (req, res) => {
  try {
    const paciente = await getPaciente(req.params.id, (req as any).user);
    if (!paciente) return res.status(404).json({ error: 'Paciente nao encontrado' });

    const { inicio, fim } = parseResumoClinicoPeriodo(req.query);
    const inicioTexto = dateKey(inicio);
    const fimTexto = dateKey(fim);
    const filtroPeriodo = { pacienteId: req.params.id, dataHora: { $gte: inicio, $lte: fim } };
    const [refeicoes, insulinas, atividades, alertasAtivos, planosAtivos] = await Promise.all([
      Refeicao.find(filtroPeriodo).sort({ dataHora: -1 }),
      InsulinaAdministracao.find(filtroPeriodo).sort({ dataHora: -1 }),
      AtividadeFisica.find(filtroPeriodo).sort({ dataHora: -1 }),
      Alerta.find({ pacienteId: req.params.id, visualizado: false }).sort({ dataHora: -1 }),
      PlanoRefeicoes.countDocuments({
        pacienteId: req.params.id,
        suspenso: { $ne: true },
        dataInicio: { $lte: fim },
        dataFim: { $gte: inicio }
      })
    ]);

    const inicioDia = Date.UTC(inicio.getUTCFullYear(), inicio.getUTCMonth(), inicio.getUTCDate());
    const fimDia = Date.UTC(fim.getUTCFullYear(), fim.getUTCMonth(), fim.getUTCDate());
    const diasPeriodo = Math.max(1, Math.floor((fimDia - inicioDia) / 86400000) + 1);
    const hidratosTotal = refeicoes.reduce((sum: number, item: any) => sum + Number(item.totalHidratosCarbono || 0), 0);
    const acucaresTotal = refeicoes.reduce((sum: number, item: any) => sum + Number(item.totalAcucares || 0), 0);
    const minutosAtividade = atividades.reduce((sum: number, item: any) => sum + Number(item.duracaoMinutos || 0), 0);
    const minutosAtividadeEquivalentes = atividades.reduce(
      (sum: number, item: any) => sum + minutosEquivalentesAtividade(item),
      0
    );
    const caloriasAtividade = atividades.reduce((sum: number, item: any) => sum + Number(item.caloriasEstimadas || 0), 0);
    const diasComRegistos = new Set([
      ...refeicoes.map((item: any) => dateKey(item.dataHora)),
      ...insulinas.map((item: any) => dateKey(item.dataHora)),
      ...atividades.map((item: any) => dateKey(item.dataHora))
    ]).size;
    const diasComAlertas = new Set(
      alertasAtivos
        .map((item: any) => item.dataReferencia || lisbonDateKey(item.dataHora || item.createdAt))
        .filter((data: string) => data >= inicioTexto && data <= fimTexto)
    ).size;

    const hidratosPorDia = new Map<string, number>();
    refeicoes.forEach((item: any) => {
      const key = dateKey(item.dataHora);
      hidratosPorDia.set(key, (hidratosPorDia.get(key) || 0) + Number(item.totalHidratosCarbono || 0));
    });
    const atividadePorDia = new Map<string, number>();
    atividades.forEach((item: any) => {
      const key = dateKey(item.dataHora);
      atividadePorDia.set(key, (atividadePorDia.get(key) || 0) + minutosEquivalentesAtividade(item));
    });
    const alertasPorTipo = new Map<string, number>();
    alertasAtivos.forEach((item: any) => {
      const tipo = alertaLabel(item.tipoAlerta);
      alertasPorTipo.set(tipo, (alertasPorTipo.get(tipo) || 0) + 1);
    });

    const eventos = [
      ...refeicoes.slice(0, 3).map((item: any) => ({
        id: String(item._id), tipo: 'refeicao', titulo: nomesRefeicao[item.tipoRefeicao] || label(item.tipoRefeicao),
        dataHora: item.dataHora, resumo: `${Number(item.totalHidratosCarbono || 0).toFixed(1)} g de hidratos`
      })),
      ...insulinas.slice(0, 3).map((item: any) => ({
        id: String(item._id), tipo: 'insulina', titulo: `Insulina ${label(item.tipoInsulina)}`,
        dataHora: item.dataHora, resumo: `${item.dose} ${item.unidade || 'UI'}`
      })),
      ...atividades.slice(0, 3).map((item: any) => ({
        id: String(item._id), tipo: 'atividade', titulo: item.tipoAtividade,
        dataHora: item.dataHora, resumo: `${item.duracaoMinutos} min`
      })),
      ...alertasAtivos.slice(0, 3).map((item: any) => ({
        id: String(item._id), tipo: 'alerta', titulo: alertaLabel(item.tipoAlerta),
        dataHora: item.dataHora, resumo: item.mensagem
      }))
    ].sort((a: any, b: any) => new Date(b.dataHora).getTime() - new Date(a.dataHora).getTime()).slice(0, 6);

    const totalRegistos = refeicoes.length + insulinas.length + atividades.length;
    let estadoGeral = 'Acompanhamento estável';
    let estadoDescricao = 'Os registos disponíveis não evidenciam necessidades prioritárias neste resumo.';
    if (alertasAtivos.length >= 3) {
      estadoGeral = 'Requer acompanhamento';
      estadoDescricao = 'Existem vários alertas ativos que podem requerer atenção.';
    } else if (totalRegistos < 3) {
      estadoGeral = 'Poucos dados recentes';
      estadoDescricao = 'A interpretação pode estar limitada pela quantidade de registos disponíveis.';
    } else if (!atividades.length) {
      estadoGeral = 'Atividade física insuficiente registada';
      estadoDescricao = 'Não existem atividades físicas registadas no período selecionado.';
    } else if (hidratosTotal / diasPeriodo > 150 || acucaresTotal / diasPeriodo > 50) {
      estadoGeral = 'Atenção ao padrão alimentar';
      estadoDescricao = 'Os valores médios registados podem justificar revisão do padrão alimentar.';
    }

    const sugestoes: string[] = [];
    if (alertasAtivos.length) sugestoes.push('Rever alertas recentes e avaliar necessidade de ajuste no acompanhamento.');
    if (minutosAtividadeEquivalentes < objetivoMinimoAtividadePeriodo(diasPeriodo)) {
      sugestoes.push('Pode ser útil incentivar aumento gradual da atividade física para atingir o mínimo recomendado, conforme tolerância e orientação clínica.');
    }
    if (hidratosTotal / diasPeriodo > 150) sugestoes.push('Pode ser adequado rever o padrão alimentar e a distribuição de hidratos ao longo do dia.');
    if (totalRegistos < 3) sugestoes.push('A interpretação pode ser limitada pela ausência de dados recentes.');
    if (!sugestoes.length) sugestoes.push('Manter o acompanhamento e a regularidade dos registos.');

    const user = paciente.userId || {};
    return res.json({
      paciente: {
        id: String(paciente._id),
        nome: user.name || 'Paciente',
        email: user.email || '',
        dataNascimento: paciente.dataNascimento,
        peso: paciente.peso,
        altura: paciente.altura,
        objetivoPrincipal: paciente.objetivoPrincipal ? label(paciente.objetivoPrincipal) : undefined,
        insulinaRegular: Boolean(paciente.tomaInsulinaRegularmente),
        medicoResponsavel: paciente.medicoId?.userId?.name || 'Não atribuído',
        ultimoRegisto: eventos[0]?.dataHora
      },
      periodo: { inicio, fim, dias: diasPeriodo },
      indicadores: {
        totalRefeicoes: refeicoes.length,
        mediaHidratosDia: Math.round((hidratosTotal / diasPeriodo) * 10) / 10,
        mediaAcucaresDia: Math.round((acucaresTotal / diasPeriodo) * 10) / 10,
        totalInsulina: insulinas.length,
        totalAtividades: atividades.length,
        minutosAtividade,
        minutosAtividadeEquivalentes,
        caloriasMediasAtividade: atividades.length ? Math.round(caloriasAtividade / atividades.length) : 0,
        alertasAtivos: alertasAtivos.length,
        diasComAlertas,
        diasComRegistos,
        planosAtivos,
        ultimaRefeicao: refeicoes[0]?.dataHora,
        ultimaInsulina: insulinas[0]?.dataHora,
        ultimaAtividade: atividades[0]?.dataHora
      },
      estadoGeral: { titulo: estadoGeral, descricao: estadoDescricao },
      graficos: {
        hidratosPorDia: chartSeries(hidratosPorDia),
        atividadePorDia: chartSeries(atividadePorDia),
        alertasPorTipo: [...alertasPorTipo.entries()].map(([tipo, total]) => ({ tipo, total }))
      },
      alertasPrioritarios: alertasAtivos.slice(0, 5).map((item: any) => ({
        id: String(item._id),
        tipo: alertaLabel(item.tipoAlerta),
        descricao: item.mensagem,
        gravidade: gravidadeLabel(item.gravidade),
        dataHora: item.dataHora
      })),
      ultimosRegistos: eventos,
      sugestoes
    });
  } catch (error) {
    const message = (error as Error).message;
    return res.status(message === 'Periodo invalido' ? 400 : 500).json({ error: message });
  }
});

router.get('/:id/historico-alimentar', requireMedico, async (req, res) => {
  try {
    const paciente = await getPaciente(req.params.id, (req as any).user);
    if (!paciente) return res.status(404).json({ error: 'Paciente nao encontrado' });

    const data = String(req.query.data || new Date().toISOString().slice(0, 10));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) {
      return res.status(400).json({ error: 'A data deve usar o formato YYYY-MM-DD.' });
    }
    const inicio = new Date(`${data}T00:00:00.000Z`);
    if (Number.isNaN(inicio.getTime())) return res.status(400).json({ error: 'Data inválida.' });
    const fim = new Date(inicio);
    fim.setUTCDate(fim.getUTCDate() + 1);

    const [refeicoesRegistadas, planosAtivos] = await Promise.all([
      Refeicao.find({
        pacienteId: req.params.id,
        dataHora: { $gte: inicio, $lt: fim }
      }).populate('alimentos.alimentoId').sort({ dataHora: 1 }),
      PlanoRefeicoes.find({
        pacienteId: req.params.id,
        suspenso: { $ne: true },
        dataInicio: { $lte: inicio },
        dataFim: { $gte: inicio }
      }).sort({ dataInicio: -1, createdAt: -1 })
    ]);

    const refeicoes = refeicoesRegistadas.map((refeicao: any) =>
      mapRefeicaoHistorico(refeicao, nomesRefeicao[refeicao.tipoRefeicao] || label(refeicao.tipoRefeicao))
    );
    const totaisDia = arredondarTotais(refeicoes.reduce(
      (total: any, refeicao: any) => somarTotais(total, refeicao.totais),
      totaisVazios()
    ));
    const plano = getPlanoEmVigorNaData(planosAtivos, data);
    const metas = plano ? getTotaisPlanoNaData(plano, data) : null;
    const avisosPlano = await sincronizarAlertasPlanoDiario(req.params.id, inicio);

    return res.json({
      paciente: {
        id: String(paciente._id),
        nome: paciente.userId?.name || 'Paciente',
        email: paciente.userId?.email || ''
      },
      data,
      planoAtivo: plano ? {
        id: String(plano._id),
        titulo: plano.nomePlano,
        dataInicio: plano.dataInicio,
        dataFim: plano.dataFim,
        ...(metas ? arredondarTotais(metas) : {})
      } : null,
      multiplosPlanosAtivos: planosAtivos.length > 1,
      refeicoes,
      totaisDia,
      avisosPlano: avisosPlano.map((alerta: any) => ({
        id: String(alerta._id),
        tipo: alertaLabel(alerta.tipoAlerta),
        mensagem: mensagemAlerta(alerta.tipoAlerta, alerta.mensagem),
        gravidade: gravidadeLabel(alerta.gravidade),
        valorConsumido: alerta.valorConsumido,
        limiteDefinido: alerta.limiteDefinido,
        data: alerta.dataReferencia || data
      })),
      estatisticas: calcularEstatisticas(totaisDia, metas)
    });
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

router.get('/:id/historico-alimentar-clinico', requireMedico, async (req, res) => {
  try {
    const paciente = await getPaciente(req.params.id, (req as any).user);
    if (!paciente) return res.status(404).json({ error: 'Paciente não encontrado' });

    const { inicio, fim, inicioTexto, fimTexto, dias: totalDias } = parseIntervaloAlimentar(req.query);
    const [refeicoesRegistadas, planos, alertas] = await Promise.all([
      Refeicao.find({ pacienteId: req.params.id, dataHora: { $gte: inicio, $lte: fim } })
        .populate('alimentos.alimentoId')
        .sort({ dataHora: 1 }),
      PlanoRefeicoes.find({
        pacienteId: req.params.id,
        suspenso: { $ne: true },
        dataInicio: { $lte: fim },
        dataFim: { $gte: inicio }
      }).sort({ dataInicio: -1, createdAt: -1 }),
      Alerta.find({
        pacienteId: req.params.id,
        tipoAlerta: { $in: tiposAlertaAlimentar },
        $or: [
          { dataReferencia: { $gte: inicioTexto, $lte: fimTexto } },
          { dataReferencia: { $exists: false }, dataHora: { $gte: inicio, $lte: fim } }
        ]
      }).sort({ dataHora: -1 })
    ]);

    const refeicoes = refeicoesRegistadas.map((documento: any) => ({
      ...mapRefeicaoHistorico(documento, nomesRefeicao[documento.tipoRefeicao] || label(documento.tipoRefeicao)),
      acucares: arredondar(Number(documento.totalAcucares || 0), 2),
      fibra: arredondar(Number(documento.totalFibra || 0), 2)
    }));
    const refeicoesPorDia = new Map<string, any[]>();
    refeicoes.forEach((refeicao: any) => {
      const chave = dateKey(refeicao.dataHora);
      refeicoesPorDia.set(chave, [...(refeicoesPorDia.get(chave) || []), refeicao]);
    });
    const alertasPorDia = new Map<string, any[]>();
    alertas.forEach((alerta: any) => {
      const chave = alerta.dataReferencia || dateKey(alerta.dataHora);
      alertasPorDia.set(chave, [...(alertasPorDia.get(chave) || []), alerta]);
    });

    const dias = [];
    const cursor = new Date(inicio);
    while (cursor <= fim) {
      const data = dateKey(cursor);
      const refeicoesDia = refeicoesPorDia.get(data) || [];
      const alertasDia = alertasPorDia.get(data) || [];
      const totais = arredondarTotais(refeicoesDia.reduce(
        (total: any, refeicao: any) => somarTotais(total, refeicao.totais),
        totaisVazios()
      ));
      const acucares = arredondar(refeicoesDia.reduce((total: number, refeicao: any) => total + refeicao.acucares, 0), 2);
      const fibra = arredondar(refeicoesDia.reduce((total: number, refeicao: any) => total + refeicao.fibra, 0), 2);
      const plano = getPlanoEmVigorNaData(planos, data);
      const metas = plano ? getTotaisPlanoNaData(plano, data) : null;
      const percentagem = (valor: number, limite?: number) => limite && limite > 0
        ? arredondar((valor / limite) * 100)
        : null;
      const percentagens = metas ? {
        calorias: percentagem(totais.calorias, metas.calorias),
        hidratos: percentagem(totais.hidratos, metas.hidratos),
        proteina: percentagem(totais.proteina, metas.proteina),
        gordura: percentagem(totais.gordura, metas.gordura),
        acucares: percentagem(acucares, metas.acucares),
        fibra: percentagem(fibra, metas.fibra)
      } : null;
      const percentagensDefinidas = Object.values(percentagens || {}).filter((valor): valor is number => valor !== null);
      const diferenca = (campo: string, consumido: any) => arredondar((Number(consumido[campo]) || 0) - (Number(metas?.[campo]) || 0));
      const totaisCompletos = { ...totais, acucares, fibra };
      const diferencas = metas ? Object.fromEntries(
        ['calorias', 'hidratos', 'proteina', 'gordura', 'acucares', 'fibra']
          .map((campo) => [campo, diferenca(campo, totaisCompletos)])
      ) : null;
      const estado = !plano
        ? 'sem_plano'
        : !metas || !percentagensDefinidas.length
          ? 'plano_sem_refeicoes'
          : percentagensDefinidas.some((valor) => valor > 110)
            ? 'acima'
            : percentagensDefinidas.every((valor) => valor < 90)
              ? 'abaixo'
              : 'dentro';

      dias.push({
        data,
        totalRefeicoes: refeicoesDia.length,
        totais: totaisCompletos,
        comparacaoPlano: {
          estado,
          planoId: plano ? String(plano._id) : null,
          planoTitulo: plano?.nomePlano || null,
          metas,
          percentagens,
          diferencas
        },
        alertas: alertasDia.map((alerta: any) => ({
          id: String(alerta._id),
          tipo: alertaLabel(alerta.tipoAlerta),
          mensagem: mensagemAlerta(alerta.tipoAlerta, alerta.mensagem),
          gravidade: gravidadeLabel(alerta.gravidade)
        })),
        refeicoes: refeicoesDia
      });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }

    const totaisPeriodo = dias.reduce((total: any, dia: any) => ({
      calorias: total.calorias + dia.totais.calorias,
      hidratos: total.hidratos + dia.totais.hidratos,
      proteina: total.proteina + dia.totais.proteina,
      gordura: total.gordura + dia.totais.gordura,
      acucares: total.acucares + dia.totais.acucares,
      fibra: total.fibra + dia.totais.fibra
    }), { calorias: 0, hidratos: 0, proteina: 0, gordura: 0, acucares: 0, fibra: 0 });
    const refeicaoMaiorHidratos = [...refeicoes].sort((a: any, b: any) => b.totais.hidratos - a.totais.hidratos)[0];
    const hidratosPorTipo = new Map<string, { total: number; quantidade: number }>();
    refeicoes.forEach((refeicao: any) => {
      const atual = hidratosPorTipo.get(refeicao.nome) || { total: 0, quantidade: 0 };
      hidratosPorTipo.set(refeicao.nome, { total: atual.total + refeicao.totais.hidratos, quantidade: atual.quantidade + 1 });
    });
    const tipoMaiorHidratos = [...hidratosPorTipo.entries()]
      .map(([tipo, valor]) => ({ tipo, media: valor.total / valor.quantidade }))
      .sort((a, b) => b.media - a.media)[0];
    const diasComRefeicoes = dias.filter((dia: any) => dia.totalRefeicoes > 0);
    const diasSemRegistos = totalDias - diasComRefeicoes.length;
    const diasAcimaLimite = dias.filter((dia: any) => dia.comparacaoPlano.estado === 'acima').length;
    const diaMaiorCalorias = [...diasComRefeicoes].sort((a: any, b: any) => b.totais.calorias - a.totais.calorias)[0];
    const padroesObservados: string[] = [];
    if (!refeicoes.length) {
      padroesObservados.push('Não existem refeições registadas no período selecionado.');
    } else {
      if (diasSemRegistos) padroesObservados.push(`Existem ${diasSemRegistos} dia(s) sem registo alimentar no período selecionado.`);
      if (refeicaoMaiorHidratos) padroesObservados.push(`A refeição com maior carga de hidratos foi ${refeicaoMaiorHidratos.nome}, com ${arredondar(refeicaoMaiorHidratos.totais.hidratos)} g.`);
      if (tipoMaiorHidratos) padroesObservados.push(`${tipoMaiorHidratos.tipo} apresenta a maior média de hidratos por refeição (${arredondar(tipoMaiorHidratos.media)} g).`);
      if (diaMaiorCalorias) padroesObservados.push(`O maior consumo calórico registado ocorreu em ${diaMaiorCalorias.data}, com ${arredondar(diaMaiorCalorias.totais.calorias)} kcal.`);
      if (diasAcimaLimite) padroesObservados.push(`Foram identificados ${diasAcimaLimite} dia(s) acima de pelo menos um limite definido no plano.`);
    }
    padroesObservados.push('Os valores apresentados dependem dos registos introduzidos pelo paciente.');

    return res.json({
      paciente: {
        id: String(paciente._id),
        nome: paciente.userId?.name || 'Paciente',
        email: paciente.userId?.email || ''
      },
      periodo: { inicio: inicioTexto, fim: fimTexto, dias: totalDias },
      resumo: {
        totalRefeicoes: refeicoes.length,
        mediaCaloriasDia: arredondar(totaisPeriodo.calorias / totalDias),
        mediaHidratosDia: arredondar(totaisPeriodo.hidratos / totalDias),
        mediaProteinaDia: arredondar(totaisPeriodo.proteina / totalDias),
        mediaGorduraDia: arredondar(totaisPeriodo.gordura / totalDias),
        mediaAcucaresDia: arredondar(totaisPeriodo.acucares / totalDias),
        diasAcimaLimite,
        totalAlertas: alertas.length
      },
      planoDisponivel: planos.length > 0,
      dias,
      padroesObservados
    });
  } catch (error) {
    const mensagem = (error as Error).message;
    const invalido = mensagem.includes('datas') || mensagem.includes('Intervalo') || mensagem.includes('370');
    return res.status(invalido ? 400 : 500).json({ error: mensagem });
  }
});

router.get('/:id/alertas', requireMedico, async (req, res) => {
  try {
    const paciente = await getPaciente(req.params.id, (req as any).user);
    if (!paciente) return res.status(404).json({ error: 'Paciente nao encontrado' });

    await sincronizarAlertasPlanoDiario(req.params.id, new Date());
    const alertas = await Alerta.find({ pacienteId: req.params.id, visualizado: false }).sort({ dataHora: -1 });
    return res.json(alertas.map((alerta: any) => ({
      id: String(alerta._id),
      tipo: alertaLabel(alerta.tipoAlerta),
      descricao: mensagemAlerta(alerta.tipoAlerta, alerta.mensagem),
      data: alerta.dataHora,
      gravidade: gravidadeLabel(alerta.gravidade),
      estado: alerta.visualizado ? 'Visto' : 'Pendente'
    })));
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

router.patch('/:id/alertas/dia/:data/visto', requireMedico, async (req, res) => {
  try {
    const paciente = await getPaciente(req.params.id, (req as any).user);
    if (!paciente) return res.status(404).json({ error: 'Paciente nao encontrado' });

    const data = String(req.params.data);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) {
      return res.status(400).json({ error: 'A data deve usar o formato YYYY-MM-DD.' });
    }

    const { inicio, fim } = lisbonDayInterval(data);
    const resultado = await Alerta.updateMany(
      {
        pacienteId: req.params.id,
        visualizado: false,
        $or: [
          { dataReferencia: data },
          { dataReferencia: { $exists: false }, dataHora: { $gte: inicio, $lt: fim } }
        ]
      },
      { $set: { visualizado: true } }
    );

    return res.json({ atualizados: resultado.modifiedCount });
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

router.get('/:id/refeicoes', requireMedico, async (req, res) => {
  try {
    const paciente = await getPaciente(req.params.id, (req as any).user);
    if (!paciente) return res.status(404).json({ error: 'Paciente nao encontrado' });

    const [refeicoes, avaliacoes] = await Promise.all([
      Refeicao.find({ pacienteId: req.params.id }).sort({ dataHora: -1 }),
      AvaliacaoNutricional.find({ pacienteId: req.params.id }).sort({ dataHora: -1 })
    ]);
    const avaliacaoPorRefeicao = new Map<string, string>(
      avaliacoes.map((item: any) => [String(item.refeicaoId), String(item.classificacao)])
    );

    return res.json(refeicoes.map((refeicao: any) => ({
      id: String(refeicao._id),
      dataHora: refeicao.dataHora,
      tipo: label(refeicao.tipoRefeicao),
      hidratosCarbono: refeicao.totalHidratosCarbono || 0,
      acucares: refeicao.totalAcucares || 0,
      glicemiaAntesRefeicao: refeicao.glicemiaAntesRefeicao,
      observacoes: refeicao.observacoes || '',
      avaliacao: avaliacaoLabel(avaliacaoPorRefeicao.get(String(refeicao._id)))
    })));
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

router.get('/:id/insulina', requireMedico, async (req, res) => {
  try {
    const paciente = await getPaciente(req.params.id, (req as any).user);
    if (!paciente) return res.status(404).json({ error: 'Paciente nao encontrado' });

    const registos = await InsulinaAdministracao.find({ pacienteId: req.params.id }).sort({ dataHora: -1 });
    return res.json(registos.map((registo: any) => ({
      id: String(registo._id),
      dataHora: registo.dataHora,
      tipo: label(registo.tipoInsulina),
      dose: registo.dose,
      unidade: registo.unidade || 'UI',
      associadaRefeicao: registo.associadaARefeicao ? 'Sim' : 'Não',
      observacoes: registo.observacoes || ''
    })));
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

router.get('/:id/atividades', requireMedico, async (req, res) => {
  try {
    const paciente = await getPaciente(req.params.id, (req as any).user);
    if (!paciente) return res.status(404).json({ error: 'Paciente nao encontrado' });

    const atividades = await AtividadeFisica.find({ pacienteId: req.params.id }).sort({ dataHora: -1 });
    return res.json(atividades.map((atividade: any) => ({
      id: String(atividade._id),
      dataHora: atividade.dataHora,
      tipo: atividade.tipoAtividade,
      duracaoMinutos: atividade.duracaoMinutos,
      intensidade: label(atividade.intensidade),
      caloriasEstimadas: atividade.caloriasEstimadas || 0,
      observacoes: atividade.observacoes || ''
    })));
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

router.get('/:id/plano-refeicoes/resumo', requireMedico, async (req, res) => {
  try {
    const paciente = await getPaciente(req.params.id, (req as any).user);
    if (!paciente) return res.status(404).json({ error: 'Paciente nao encontrado' });

    const plano = await getPlanoAtual(req.params.id);
    if (!plano) return res.json(null);

    if (Array.isArray(plano.dias) && plano.dias.length) {
      const totais = plano.dias.map((dia: any) => dia.totaisDia || {});
      const divisor = totais.length || 1;
      return res.json({
        caloriasDiariasMedias: Math.round(totais.reduce((sum: number, item: any) => sum + Number(item.calorias || 0), 0) / divisor),
        hidratosCarbonoMedios: Math.round(totais.reduce((sum: number, item: any) => sum + Number(item.hidratos || 0), 0) / divisor),
        acucaresMedios: Math.round(totais.reduce((sum: number, item: any) => sum + Number(item.acucares || 0), 0) / divisor)
      });
    }
    const refeicoes = plano.refeicoesPlaneadas || [];
    const totaisPorDia = new Map<string, { calorias: number; hidratos: number; acucares: number }>();

    refeicoes.forEach((refeicao: any, index: number) => {
      const dia = refeicao.dataHora
        ? new Date(refeicao.dataHora).toISOString().slice(0, 10)
        : `sem-data-${index}`;
      const total = totaisPorDia.get(dia) || { calorias: 0, hidratos: 0, acucares: 0 };
      total.calorias += refeicao.totalCalorias || 0;
      total.hidratos += refeicao.totalHidratosCarbono || 0;
      total.acucares += refeicao.totalAcucares || 0;
      totaisPorDia.set(dia, total);
    });

    const totais = [...totaisPorDia.values()];
    const divisor = totais.length || 1;
    return res.json({
      caloriasDiariasMedias: Math.round(totais.reduce((sum, item) => sum + item.calorias, 0) / divisor),
      hidratosCarbonoMedios: Math.round(totais.reduce((sum, item) => sum + item.hidratos, 0) / divisor),
      acucaresMedios: Math.round(totais.reduce((sum, item) => sum + item.acucares, 0) / divisor),
    });
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

router.get('/:id/plano-refeicoes/observacoes', requireMedico, async (req, res) => {
  try {
    const paciente = await getPaciente(req.params.id, (req as any).user);
    if (!paciente) return res.status(404).json({ error: 'Paciente nao encontrado' });

    const plano = await getPlanoAtual(req.params.id);
    return res.json(parseObservacoes(plano?.observacoes));
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

router.post('/:id/plano-refeicoes/observacoes', requireMedico, async (req, res) => {
  try {
    const paciente = await getPaciente(req.params.id, (req as any).user);
    if (!paciente) return res.status(404).json({ error: 'Paciente nao encontrado' });

    const observacao = String(req.body?.observacao || '').trim().replace(/\r?\n/g, ' ');
    if (!observacao) return res.status(400).json({ error: 'Observacao obrigatoria' });

    const plano = await getPlanoAtual(req.params.id);
    if (!plano) return res.status(404).json({ error: 'Plano de refeicoes nao encontrado' });

    const data = new Date().toISOString();
    plano.observacoes = `${plano.observacoes ? `${plano.observacoes}\n` : ''}[${data}] ${observacao}`;
    await plano.save();

    return res.status(201).json({ id: `observacao-${Date.now()}`, texto: observacao, data });
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

router.get('/:id/plano-refeicoes/export/xml', requireMedico, async (req, res) => {
  try {
    const paciente = await getPaciente(req.params.id, (req as any).user);
    if (!paciente) return res.status(404).json({ error: 'Paciente nao encontrado' });

    const plano = await getPlanoAtual(req.params.id);
    if (!plano) return res.status(404).json({ error: 'Plano de refeicoes nao encontrado' });

    const refeicoesXml = (plano.refeicoesPlaneadas || []).map((refeicao: any) => [
      '  <refeicao>',
      `    <id>${escapeXml(refeicao._id)}</id>`,
      `    <tipo>${escapeXml(refeicao.tipoRefeicao)}</tipo>`,
      `    <calorias>${escapeXml(refeicao.totalCalorias)}</calorias>`,
      `    <hidratosCarbono>${escapeXml(refeicao.totalHidratosCarbono)}</hidratosCarbono>`,
      `    <acucares>${escapeXml(refeicao.totalAcucares)}</acucares>`,
      '  </refeicao>'
    ].join('\n')).join('\n');
    const diasXml = (plano.dias || []).map((dia: any) => [
      `  <dia semana="${escapeXml(dia.diaSemana)}">`,
      ...(dia.refeicoes || []).map((refeicao: any) => [
        `    <refeicao tipo="${escapeXml(refeicao.tipo)}" hora="${escapeXml(refeicao.horaSugerida)}" avaliacao="${escapeXml(refeicao.avaliacao)}">`,
        ...(refeicao.itens || []).map((item: any) => `      <alimento quantidadeGramas="${escapeXml(item.quantidadeGramas)}">${escapeXml(item.nomeAlimento)}</alimento>`),
        `      <calorias>${escapeXml(refeicao.totais?.calorias || 0)}</calorias>`,
        '    </refeicao>'
      ].join('\n')),
      '  </dia>'
    ].join('\n')).join('\n');
    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      `<planoRefeicoes id="${escapeXml(plano._id)}" pacienteId="${escapeXml(req.params.id)}">`,
      `  <nome>${escapeXml(plano.nomePlano)}</nome>`,
      `  <estado>${escapeXml(calcularEstadoPlano(plano.dataInicio, plano.dataFim, Boolean(plano.suspenso)))}</estado>`,
      diasXml || refeicoesXml,
      '</planoRefeicoes>'
    ].join('\n');

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="plano-refeicoes-${req.params.id}.xml"`);
    return res.send(xml);
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

router.get('/:id/plano-refeicoes', requireMedico, async (req, res) => {
  try {
    const paciente = await getPaciente(req.params.id, (req as any).user);
    if (!paciente) return res.status(404).json({ error: 'Paciente nao encontrado' });

    const plano = await getPlanoAtual(req.params.id);
    if (!plano) return res.json(null);

    if (Array.isArray(plano.dias) && plano.dias.length) {
      return res.json({
        pacienteId: req.params.id,
        objetivoPrincipal: paciente.objetivoPrincipal ? label(paciente.objetivoPrincipal) : plano.nomePlano,
        estadoPlano: estadoPlanoLabel(calcularEstadoPlano(plano.dataInicio, plano.dataFim, Boolean(plano.suspenso))),
        refeicoes: [],
        dias: plano.dias
      });
    }
    const avaliacoes = await AvaliacaoNutricional.find({
      pacienteId: req.params.id,
      refeicaoId: { $in: plano.refeicoesPlaneadas.map((item: any) => item._id) }
    });
    const avaliacaoPorRefeicao = new Map<string, string>(
      avaliacoes.map((item: any) => [String(item.refeicaoId), String(item.classificacao)])
    );

    return res.json({
      pacienteId: req.params.id,
      objetivoPrincipal: paciente.objetivoPrincipal ? label(paciente.objetivoPrincipal) : plano.nomePlano,
      estadoPlano: estadoPlanoLabel(calcularEstadoPlano(plano.dataInicio, plano.dataFim, Boolean(plano.suspenso))),
      refeicoes: plano.refeicoesPlaneadas.map((refeicao: any) => ({
        id: String(refeicao._id),
        dia: refeicao.dataHora ? new Intl.DateTimeFormat('pt-PT', { weekday: 'long' }).format(refeicao.dataHora) : 'Sem data',
        tipoRefeicao: label(refeicao.tipoRefeicao),
        alimentos: (refeicao.alimentos || []).map((item: any) => item.nome || item.alimentoId?.nome).filter(Boolean),
        calorias: refeicao.totalCalorias || 0,
        hidratosCarbono: refeicao.totalHidratosCarbono || 0,
        acucares: refeicao.totalAcucares || 0,
        avaliacao: avaliacaoLabel(
          avaliacaoPorRefeicao.get(String(refeicao._id)) === 'verde'
            ? 'verde'
            : avaliacaoPorRefeicao.get(String(refeicao._id)) === 'vermelho'
              ? 'vermelho'
              : avaliacaoPorRefeicao.get(String(refeicao._id)) === 'amarelo'
                ? 'amarelo'
                : undefined
        )
      }))
    });
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

router.get('/:id/planos', requireMedico, async (req, res) => {
  try {
    const paciente = await getPaciente(req.params.id, (req as any).user);
    if (!paciente) return res.status(404).json({ error: 'Paciente nao encontrado' });

    const planos = await PlanoRefeicoes.find({ pacienteId: req.params.id })
      .populate('criadoPor', 'name role')
      .sort({ dataInicio: -1 });
    return res.json(planos.map((plano: any) => ({
      id: String(plano._id),
      pacienteId: req.params.id,
      pacienteNome: paciente.userId?.name || 'Paciente',
      nomePlano: plano.nomePlano,
      dataInicio: plano.dataInicio,
      dataFim: plano.dataFim,
      estado: calcularEstadoPlano(plano.dataInicio, plano.dataFim, Boolean(plano.suspenso)),
      estadoLabel: estadoPlanoLabel(calcularEstadoPlano(plano.dataInicio, plano.dataFim, Boolean(plano.suspenso))),
      suspenso: Boolean(plano.suspenso),
      criadoPor: `${plano.criadoPor?.role === 'medico' ? 'Dr. ' : ''}${plano.criadoPor?.name || 'Utilizador'}`,
      mediaCaloriasDiaria: calcularMediaCaloriasPlano(plano),
      totalCalorias: calcularTotaisPlano(plano.refeicoes || []).calorias
    })));
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

router.post('/:id/planos', requireMedico, async (req, res) => {
  try {
    const paciente = await getPaciente(req.params.id, (req as any).user);
    if (!paciente) return res.status(404).json({ error: 'Paciente nao encontrado' });

    const nomePlano = String(req.body?.nomePlano || '').trim();
    if (!nomePlano) return res.status(400).json({ error: 'O título do plano é obrigatório.' });
    validarDatasPlano(req.body.dataInicio, req.body.dataFim);
    const dias = await normalizarDiasPlano(req.body?.dias);
    const plano = await PlanoRefeicoes.create({
      pacienteId: req.params.id,
      criadoPor: (req as any).user.id,
      nomePlano,
      dataInicio: req.body.dataInicio,
      dataFim: req.body.dataFim,
      estado: calcularEstadoPlano(req.body.dataInicio, req.body.dataFim),
      suspenso: false,
      observacoes: req.body.observacoes || '',
      dias,
      refeicoes: [],
      totais: calcularTotaisDias(dias)
    });
    return res.status(201).json({ id: String(plano._id) });
  } catch (error) {
    return res.status(400).json({ error: (error as Error).message });
  }
});

router.get('/:id/export/xml', requireMedico, async (req, res) => {
  try {
    const paciente = await getPaciente(req.params.id, (req as any).user);
    if (!paciente) return res.status(404).json({ error: 'Paciente nao encontrado' });

    const [refeicoes, insulinas, atividades, alertas, planosRefeicoes, avaliacoesNutricionais] = await Promise.all([
      Refeicao.find({ pacienteId: req.params.id }).populate('alimentos.alimentoId').sort({ dataHora: -1 }),
      InsulinaAdministracao.find({ pacienteId: req.params.id }).sort({ dataHora: -1 }),
      AtividadeFisica.find({ pacienteId: req.params.id }).sort({ dataHora: -1 }),
      Alerta.find({ pacienteId: req.params.id }).sort({ dataHora: -1 }),
      PlanoRefeicoes.find({ pacienteId: req.params.id }).populate('criadoPor').populate('refeicoesPlaneadas').sort({ dataInicio: -1 }),
      AvaliacaoNutricional.find({ pacienteId: req.params.id }).populate('refeicaoId').sort({ dataHora: -1 })
    ]);
    const xml = buildPatientReportXml({ paciente, refeicoes, insulinas, atividades, alertas, planosRefeicoes, avaliacoesNutricionais });
    const validation = validateXmlAgainstPatientReportXsd(xml, path.resolve(__dirname, '../xsd/patient-report.xsd'));

    if (!validation.valid) return res.status(500).json({ error: 'XML gerado nao e valido contra o XSD', details: validation.errors });

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="patient-report-${req.params.id}.xml"`);
    return res.send(xml);
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

router.get('/:id', requireMedico, async (req, res) => {
  try {
    console.log('[DEBUG BACKEND PACIENTE DETALHE] req.params.id:', req.params.id);
    console.log('[DEBUG BACKEND PACIENTE DETALHE] req.user:', (req as any).user);
    console.log('[DEBUG BACKEND PACIENTE DETALHE] ObjectId válido:', mongoose.Types.ObjectId.isValid(req.params.id));

    const paciente = await getPaciente(req.params.id, (req as any).user);
    console.log('[DEBUG BACKEND PACIENTE DETALHE] paciente encontrado:', paciente);

    if (!paciente) {
      console.log('[DEBUG BACKEND PACIENTE DETALHE] paciente não encontrado ou acesso negado para id=', req.params.id);
      return res.status(404).json({ error: 'Paciente nao encontrado' });
    }

    const medico = await getMedicoForUser((req as any).user.id);
    console.log('[DEBUG BACKEND PACIENTE DETALHE] medico encontrado:', medico);
    console.log('[DEBUG BACKEND PACIENTE DETALHE] paciente.medicoId:', paciente.medicoId);
    console.log('[DEBUG BACKEND PACIENTE DETALHE] medico._id:', medico?._id);
    console.log('[DEBUG BACKEND PACIENTE DETALHE] req.user.id:', (req as any).user?.id);

    return res.json(await mapPaciente(paciente));
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

module.exports = router;

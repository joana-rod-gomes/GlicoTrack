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
const { normalizarRefeicoesPlano, calcularTotaisPlano } = require('../services/planoRefeicoesEstruturado');
const { calcularEstadoPlano, estadoPlanoLabel, validarDatasPlano } = require('../services/planoRefeicoesEstado');
const {
  arredondarTotais,
  calcularEstatisticas,
  mapRefeicaoHistorico,
  somarTotais,
  totaisVazios
} = require('../services/historicoAlimentar');
const { sincronizarAlertasPlanoDiario } = require('../services/alertasPlanoDiario');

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
  const labels: Record<string, string> = {
    limite_diario_calorias: 'Limite diário de calorias ultrapassado',
    limite_diario_hidratos: 'Limite diário de hidratos ultrapassado',
    limite_diario_proteina: 'Limite diário de proteína ultrapassado',
    limite_diario_gordura: 'Limite diário de gordura ultrapassado'
  };
  return labels[String(tipo)] || label(tipo);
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

const mapPaciente = async (paciente: any) => {
  const alertasAtivos = await Alerta.countDocuments({ pacienteId: paciente._id, visualizado: false });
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
    alertasAtivos,
    ultimoRegisto,
    medicoResponsavel: medicoUser.name || 'Não atribuído',
    estado: alertasAtivos > 0 ? 'Com alertas ativos' : 'Sem alertas ativos'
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

    return res.json(await Promise.all(pacientes.map(mapPaciente)));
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
    const plano = planosAtivos[0];
    const metas = plano ? calcularTotaisPlano(plano.refeicoes || []) : null;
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
        ...arredondarTotais(metas)
      } : null,
      multiplosPlanosAtivos: planosAtivos.length > 1,
      refeicoes,
      totaisDia,
      avisosPlano: avisosPlano.map((alerta: any) => ({
        id: String(alerta._id),
        tipo: alertaLabel(alerta.tipoAlerta),
        mensagem: alerta.mensagem,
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

router.get('/:id/alertas', requireMedico, async (req, res) => {
  try {
    const paciente = await getPaciente(req.params.id, (req as any).user);
    if (!paciente) return res.status(404).json({ error: 'Paciente nao encontrado' });

    await sincronizarAlertasPlanoDiario(req.params.id, new Date());
    const alertas = await Alerta.find({ pacienteId: req.params.id, visualizado: false }).sort({ dataHora: -1 });
    return res.json(alertas.map((alerta: any) => ({
      id: String(alerta._id),
      tipo: alertaLabel(alerta.tipoAlerta),
      descricao: alerta.mensagem,
      data: alerta.dataHora,
      gravidade: gravidadeLabel(alerta.gravidade),
      estado: alerta.visualizado ? 'Visto' : 'Pendente'
    })));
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
    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      `<planoRefeicoes id="${escapeXml(plano._id)}" pacienteId="${escapeXml(req.params.id)}">`,
      `  <nome>${escapeXml(plano.nomePlano)}</nome>`,
      `  <estado>${escapeXml(calcularEstadoPlano(plano.dataInicio, plano.dataFim, Boolean(plano.suspenso)))}</estado>`,
      refeicoesXml,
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
        alimentos: (refeicao.alimentos || []).map((item: any) => item.alimentoId?.nome).filter(Boolean),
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
    const refeicoes = normalizarRefeicoesPlano(req.body?.refeicoes);
    const plano = await PlanoRefeicoes.create({
      pacienteId: req.params.id,
      criadoPor: (req as any).user.id,
      nomePlano,
      dataInicio: req.body.dataInicio,
      dataFim: req.body.dataFim,
      estado: calcularEstadoPlano(req.body.dataInicio, req.body.dataFim),
      suspenso: false,
      observacoes: req.body.observacoes || '',
      refeicoes,
      totais: calcularTotaisPlano(refeicoes)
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

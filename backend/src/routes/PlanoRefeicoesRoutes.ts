import express = require('express');

const router = express.Router();

const PlanoRefeicoes = require('../models/planoRefeicoes');
const { normalizarRefeicoesPlano, normalizarDiasPlano, calcularTotaisPlano, calcularTotaisDias } = require('../services/planoRefeicoesEstruturado');
const { calcularEstadoPlano, validarDatasPlano } = require('../services/planoRefeicoesEstado');
const {
  verifyToken,
  verifyTokenByRole,
  buildPacienteDocumentFilter,
  canAccessPacienteId
} = require('../middleware/auth');

require('../models/paciente');
require('../models/user');
require('../models/refeicoes');

router.post('/', verifyTokenByRole(['admin', 'medico']), async (req, res) => {
  try {
    const canAccess = await canAccessPacienteId((req as any).user, req.body.pacienteId);

    if (!canAccess) {
      return res.status(403).json({ error: 'Sem permissao para criar plano para este paciente' });
    }

    validarDatasPlano(req.body.dataInicio, req.body.dataFim);
    const dias = req.body.dias ? await normalizarDiasPlano(req.body.dias) : [];
    const refeicoes = dias.length ? [] : await normalizarRefeicoesPlano(req.body.refeicoes);
    const dados = {
      pacienteId: req.body.pacienteId,
      nomePlano: req.body.nomePlano,
      dataInicio: req.body.dataInicio,
      dataFim: req.body.dataFim,
      observacoes: req.body.observacoes,
      refeicoes,
      dias,
      totais: dias.length ? calcularTotaisDias(dias) : calcularTotaisPlano(refeicoes)
    };
    const plano = new PlanoRefeicoes({
      ...dados,
      estado: calcularEstadoPlano(req.body.dataInicio, req.body.dataFim),
      suspenso: false,
      criadoPor: req.body.criadoPor || (req as any).user.id
    });

    await plano.save();

    res.status(201).json({
      message: 'Plano de refeicoes criado',
      data: plano
    });
  } catch (error) {
    res.status(400).json({ error: (error as Error).message });
  }
});

router.get('/', verifyToken, async (req, res) => {
  try {
    const filter = await buildPacienteDocumentFilter((req as any).user);

    if (!filter) {
      return res.status(403).json({ error: 'Sem permissao para consultar planos' });
    }

    const planos = await PlanoRefeicoes.find(filter)
      .populate('pacienteId')
      .populate('criadoPor')
      .populate('refeicoesPlaneadas');

    res.json(planos.map((plano: any) => {
      const data = plano.toObject();
      data.estado = calcularEstadoPlano(plano.dataInicio, plano.dataFim, Boolean(plano.suspenso));
      return data;
    }));
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

router.get('/:id', verifyToken, async (req, res) => {
  try {
    const plano = await PlanoRefeicoes.findById(req.params.id)
      .populate('pacienteId')
      .populate('criadoPor')
      .populate('refeicoesPlaneadas');

    if (!plano) {
      return res.status(404).json({ error: 'Plano nao encontrado' });
    }

    const pacienteId = String((plano.pacienteId as any)._id || plano.pacienteId);
    const canAccess = await canAccessPacienteId((req as any).user, pacienteId);

    if (!canAccess) {
      return res.status(403).json({ error: 'Sem permissao para consultar este plano' });
    }

    const data = plano.toObject();
    data.estado = calcularEstadoPlano(plano.dataInicio, plano.dataFim, Boolean(plano.suspenso));
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

router.put('/:id', verifyTokenByRole(['admin', 'medico']), async (req, res) => {
  try {
    const existingPlano = await PlanoRefeicoes.findById(req.params.id);

    if (!existingPlano) {
      return res.status(404).json({ error: 'Plano nao encontrado' });
    }

    const canAccess = await canAccessPacienteId((req as any).user, String(existingPlano.pacienteId));

    if (!canAccess) {
      return res.status(403).json({ error: 'Sem permissao para atualizar este plano' });
    }

    const dataInicio = req.body.dataInicio || existingPlano.dataInicio;
    const dataFim = req.body.dataFim || existingPlano.dataFim;
    validarDatasPlano(dataInicio, dataFim);
    const dias = req.body.dias === undefined ? undefined : await normalizarDiasPlano(req.body.dias);
    const refeicoes = req.body.refeicoes === undefined
      ? undefined
      : await normalizarRefeicoesPlano(req.body.refeicoes);
    const dados = {
      nomePlano: req.body.nomePlano,
      dataInicio: req.body.dataInicio,
      dataFim: req.body.dataFim,
      observacoes: req.body.observacoes,
      refeicoes,
      dias,
      totais: dias ? calcularTotaisDias(dias) : refeicoes ? calcularTotaisPlano(refeicoes) : undefined
    };
    Object.keys(dados).forEach((campo) => dados[campo as keyof typeof dados] === undefined && delete dados[campo as keyof typeof dados]);
    Object.assign(existingPlano, dados, {
      estado: calcularEstadoPlano(dataInicio, dataFim, Boolean(existingPlano.suspenso))
    });
    const plano = await existingPlano.save();

    res.json({
      message: 'Plano atualizado',
      data: plano
    });
  } catch (error) {
    res.status(400).json({ error: (error as Error).message });
  }
});

router.delete('/:id', verifyTokenByRole(['admin', 'medico']), async (req, res) => {
  try {
    const existingPlano = await PlanoRefeicoes.findById(req.params.id);

    if (!existingPlano) {
      return res.status(404).json({ error: 'Plano nao encontrado' });
    }

    const canAccess = await canAccessPacienteId((req as any).user, String(existingPlano.pacienteId));

    if (!canAccess) {
      return res.status(403).json({ error: 'Sem permissao para apagar este plano' });
    }

    await PlanoRefeicoes.findByIdAndDelete(req.params.id);

    res.json({ message: 'Plano apagado' });
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

module.exports = router;

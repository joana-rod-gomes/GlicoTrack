import express = require('express');

const router = express.Router();

const PlanoRefeicoes = require('../models/planoRefeicoes');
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

    const plano = new PlanoRefeicoes({
      ...req.body,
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

    res.json(planos);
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

    res.json(plano);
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

    delete req.body.pacienteId;
    delete req.body.criadoPor;

    const plano = await PlanoRefeicoes.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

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

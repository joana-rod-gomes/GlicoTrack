import express = require('express');

const router = express.Router();

const AvaliacaoNutricional = require('../models/avaliacaoNutricional');
const {
  verifyToken,
  verifyTokenByRole,
  buildPacienteDocumentFilter,
  canAccessPacienteId
} = require('../middleware/auth');

require('../models/refeicoes');

// Criar avaliacao nutricional
router.post('/', verifyTokenByRole(['admin', 'medico']), async (req, res) => {
  try {
    const canAccess = await canAccessPacienteId((req as any).user, req.body.pacienteId);

    if (!canAccess) {
      return res.status(403).json({ error: 'Sem permissao para criar avaliacao para este paciente' });
    }

    const avaliacao = new AvaliacaoNutricional(req.body);
    await avaliacao.save();

    res.status(201).json({
      message: 'Avaliacao nutricional criada',
      data: avaliacao
    });
  } catch (error) {
    res.status(400).json({
      error: (error as Error).message
    });
  }
});

// Buscar todas
router.get('/', verifyToken, async (req, res) => {
  try {
    const filter = await buildPacienteDocumentFilter((req as any).user);

    if (!filter) {
      return res.status(403).json({ error: 'Sem permissao para consultar avaliacoes' });
    }

    const avaliacoes = await AvaliacaoNutricional.find(filter)
      .populate('pacienteId')
      .populate('refeicaoId');

    res.json(avaliacoes);
  } catch (error) {
    res.status(500).json({
      error: (error as Error).message
    });
  }
});

// Buscar por ID
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const avaliacao = await AvaliacaoNutricional.findById(req.params.id)
      .populate('pacienteId')
      .populate('refeicaoId');

    if (!avaliacao) {
      return res.status(404).json({
        error: 'Avaliacao nutricional nao encontrada'
      });
    }

    const pacienteId = String((avaliacao.pacienteId as any)._id || avaliacao.pacienteId);
    const canAccess = await canAccessPacienteId((req as any).user, pacienteId);

    if (!canAccess) {
      return res.status(403).json({ error: 'Sem permissao para consultar esta avaliacao' });
    }

    res.json(avaliacao);
  } catch (error) {
    res.status(500).json({
      error: (error as Error).message
    });
  }
});

// Atualizar
router.put('/:id', verifyTokenByRole(['admin', 'medico']), async (req, res) => {
  try {
    const existingAvaliacao = await AvaliacaoNutricional.findById(req.params.id);

    if (!existingAvaliacao) {
      return res.status(404).json({
        error: 'Avaliacao nutricional nao encontrada'
      });
    }

    const canAccess = await canAccessPacienteId((req as any).user, String(existingAvaliacao.pacienteId));

    if (!canAccess) {
      return res.status(403).json({ error: 'Sem permissao para atualizar esta avaliacao' });
    }

    delete req.body.pacienteId;

    const avaliacao = await AvaliacaoNutricional.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    res.json({
      message: 'Avaliacao nutricional atualizada',
      data: avaliacao
    });
  } catch (error) {
    res.status(400).json({
      error: (error as Error).message
    });
  }
});

// Apagar
router.delete('/:id', verifyTokenByRole(['admin', 'medico']), async (req, res) => {
  try {
    const existingAvaliacao = await AvaliacaoNutricional.findById(req.params.id);

    if (!existingAvaliacao) {
      return res.status(404).json({
        error: 'Avaliacao nutricional nao encontrada'
      });
    }

    const canAccess = await canAccessPacienteId((req as any).user, String(existingAvaliacao.pacienteId));

    if (!canAccess) {
      return res.status(403).json({ error: 'Sem permissao para apagar esta avaliacao' });
    }

    await AvaliacaoNutricional.findByIdAndDelete(req.params.id);

    res.json({
      message: 'Avaliacao nutricional apagada'
    });
  } catch (error) {
    res.status(500).json({
      error: (error as Error).message
    });
  }
});

module.exports = router;

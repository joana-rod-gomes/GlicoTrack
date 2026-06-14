import express = require('express');

const router = express.Router();

const MedicoAtividade = require('../models/medicoAtividade');
const {
  verifyTokenByRole,
  canAccessPacienteId,
  getMedicoForUser
} = require('../middleware/auth');

// Criar atividade
router.post('/', verifyTokenByRole(['admin', 'medico']), async (req, res) => {
  try {
    const canAccess = await canAccessPacienteId((req as any).user, req.body.pacienteId);

    if (!canAccess) {
      return res.status(403).json({ error: 'Sem permissao para este paciente' });
    }

    if ((req as any).user.role === 'medico') {
      const medico = await getMedicoForUser((req as any).user.id);

      if (!medico) {
        return res.status(403).json({ error: 'Medico nao associado ao utilizador' });
      }

      req.body.medicoId = medico._id;
    }

    const atividade = new MedicoAtividade(req.body);

    await atividade.save();

    res.status(201).json({
      message: 'Atividade criada',
      data: atividade
    });
  } catch (error) {
    res.status(400).json({
      error: (error as Error).message
    });
  }
});

// Buscar todas atividades
router.get('/', verifyTokenByRole(['admin', 'medico']), async (req, res) => {
  try {
    let filter = {};

    if ((req as any).user.role === 'medico') {
      const medico = await getMedicoForUser((req as any).user.id);

      if (!medico) {
        return res.status(403).json({ error: 'Medico nao associado ao utilizador' });
      }

      filter = { medicoId: medico._id };
    }

    const atividades = await MedicoAtividade.find(filter)
      .populate('medicoId')
      .populate('pacienteId');

    res.json(atividades);
  } catch (error) {
    res.status(500).json({
      error: (error as Error).message
    });
  }
});

// Buscar por ID
router.get('/:id', verifyTokenByRole(['admin', 'medico']), async (req, res) => {
  try {
    const atividade = await MedicoAtividade.findById(req.params.id)
      .populate('medicoId')
      .populate('pacienteId');

    if (!atividade) {
      return res.status(404).json({
        error: 'Atividade nao encontrada'
      });
    }

    const pacienteId = String((atividade.pacienteId as any)._id || atividade.pacienteId);
    const canAccess = await canAccessPacienteId((req as any).user, pacienteId);

    if (!canAccess) {
      return res.status(403).json({ error: 'Sem permissao para consultar esta atividade' });
    }

    res.json(atividade);
  } catch (error) {
    res.status(500).json({
      error: (error as Error).message
    });
  }
});

// Atualizar
router.put('/:id', verifyTokenByRole(['admin', 'medico']), async (req, res) => {
  try {
    const existingAtividade = await MedicoAtividade.findById(req.params.id);

    if (!existingAtividade) {
      return res.status(404).json({ error: 'Atividade nao encontrada' });
    }

    const canAccess = await canAccessPacienteId((req as any).user, String(existingAtividade.pacienteId));

    if (!canAccess) {
      return res.status(403).json({ error: 'Sem permissao para atualizar esta atividade' });
    }

    delete req.body.medicoId;
    delete req.body.pacienteId;

    const atividade = await MedicoAtividade.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    res.json({
      message: 'Atividade atualizada',
      data: atividade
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
    const existingAtividade = await MedicoAtividade.findById(req.params.id);

    if (!existingAtividade) {
      return res.status(404).json({ error: 'Atividade nao encontrada' });
    }

    const canAccess = await canAccessPacienteId((req as any).user, String(existingAtividade.pacienteId));

    if (!canAccess) {
      return res.status(403).json({ error: 'Sem permissao para apagar esta atividade' });
    }

    await MedicoAtividade.findByIdAndDelete(req.params.id);

    res.json({
      message: 'Atividade apagada'
    });
  } catch (error) {
    res.status(500).json({
      error: (error as Error).message
    });
  }
});

module.exports = router;

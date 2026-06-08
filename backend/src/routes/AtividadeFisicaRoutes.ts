import express = require('express');

const router = express.Router();

const AtividadeFisica = require('../models/atividadeFisica');
const {
  verifyToken,
  verifyTokenByRole,
  buildPacienteDocumentFilter,
  canAccessPacienteId,
  getOwnPacienteId
} = require('../middleware/auth');

// Criar atividade fisica
router.post('/', verifyTokenByRole(['admin', 'paciente']), async (req, res) => {
  try {
    if ((req as any).user.role === 'paciente') {
      const pacienteId = await getOwnPacienteId((req as any).user);

      if (!pacienteId) {
        return res.status(403).json({ error: 'Paciente nao associado ao utilizador' });
      }

      req.body.pacienteId = pacienteId;
    }

    const atividade = new AtividadeFisica(req.body);
    await atividade.save();

    res.status(201).json({
      message: 'Atividade fisica criada com sucesso',
      data: atividade
    });
  } catch (error) {
    res.status(400).json({ error: (error as Error).message });
  }
});

// Buscar todas
router.get('/', verifyToken, async (req, res) => {
  try {
    const filter = await buildPacienteDocumentFilter((req as any).user);

    if (!filter) {
      return res.status(403).json({ error: 'Sem permissao para consultar atividades' });
    }

    const atividades = await AtividadeFisica.find(filter)
      .populate('pacienteId');

    res.json(atividades);
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

// Buscar por ID
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const atividade = await AtividadeFisica.findById(req.params.id)
      .populate('pacienteId');

    if (!atividade) {
      return res.status(404).json({ error: 'Atividade fisica nao encontrada' });
    }

    const pacienteId = String((atividade.pacienteId as any)._id || atividade.pacienteId);
    const canAccess = await canAccessPacienteId((req as any).user, pacienteId);

    if (!canAccess) {
      return res.status(403).json({ error: 'Sem permissao para consultar esta atividade' });
    }

    res.json(atividade);
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

// Atualizar
router.put('/:id', verifyTokenByRole(['admin', 'paciente']), async (req, res) => {
  try {
    const existingAtividade = await AtividadeFisica.findById(req.params.id);

    if (!existingAtividade) {
      return res.status(404).json({ error: 'Atividade fisica nao encontrada' });
    }

    const canAccess = await canAccessPacienteId((req as any).user, String(existingAtividade.pacienteId));

    if (!canAccess) {
      return res.status(403).json({ error: 'Sem permissao para atualizar esta atividade' });
    }

    if ((req as any).user.role === 'paciente') {
      delete req.body.pacienteId;
    }

    const atividade = await AtividadeFisica.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    res.json({
      message: 'Atividade fisica atualizada',
      data: atividade
    });
  } catch (error) {
    res.status(400).json({ error: (error as Error).message });
  }
});

// Apagar
router.delete('/:id', verifyTokenByRole(['admin', 'paciente']), async (req, res) => {
  try {
    const existingAtividade = await AtividadeFisica.findById(req.params.id);

    if (!existingAtividade) {
      return res.status(404).json({ error: 'Atividade fisica nao encontrada' });
    }

    const canAccess = await canAccessPacienteId((req as any).user, String(existingAtividade.pacienteId));

    if (!canAccess) {
      return res.status(403).json({ error: 'Sem permissao para apagar esta atividade' });
    }

    await AtividadeFisica.findByIdAndDelete(req.params.id);

    res.json({ message: 'Atividade fisica apagada' });
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

module.exports = router;

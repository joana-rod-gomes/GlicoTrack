import express = require('express');
import mongoose = require('mongoose');

const router = express.Router();

const AtividadeFisica = require('../models/atividadeFisica');
const Paciente = require('../models/paciente');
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
      .populate('pacienteId')
      .sort({ dataHora: -1 });

    res.json(atividades);
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

// Buscar atividades de um paciente com filtros opcionais
router.get('/paciente/:pacienteId', verifyToken, async (req, res) => {
  try {
    const pacienteId = req.params.pacienteId;

    if (!mongoose.Types.ObjectId.isValid(pacienteId)) {
      return res.status(400).json({ error: 'Paciente invalido' });
    }

    const paciente = await Paciente.exists({ _id: pacienteId });
    if (!paciente) {
      return res.status(404).json({ error: 'Paciente nao encontrado' });
    }

    const canAccess = await canAccessPacienteId((req as any).user, pacienteId);
    if (!canAccess) {
      return res.status(403).json({ error: 'Sem permissao para consultar este paciente' });
    }

    const filter: Record<string, any> = { pacienteId };
    const dataInicio = req.query.dataInicio ? new Date(String(req.query.dataInicio)) : null;
    const dataFim = req.query.dataFim ? new Date(String(req.query.dataFim)) : null;

    if (dataInicio && Number.isNaN(dataInicio.getTime())) {
      return res.status(400).json({ error: 'Data inicial invalida' });
    }
    if (dataFim && Number.isNaN(dataFim.getTime())) {
      return res.status(400).json({ error: 'Data final invalida' });
    }
    if (dataInicio || dataFim) {
      filter.dataHora = {};
      if (dataInicio) filter.dataHora.$gte = dataInicio;
      if (dataFim) filter.dataHora.$lte = dataFim;
    }

    if (req.query.tipoAtividade) filter.tipoAtividade = String(req.query.tipoAtividade);
    if (req.query.intensidade) {
      const intensidade = String(req.query.intensidade);
      if (!['baixa', 'moderada', 'alta'].includes(intensidade)) {
        return res.status(400).json({ error: 'Intensidade invalida' });
      }
      filter.intensidade = intensidade;
    }

    const atividades = await AtividadeFisica.find(filter).sort({ dataHora: -1 });
    return res.json(atividades);
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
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
      { new: true, runValidators: true }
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

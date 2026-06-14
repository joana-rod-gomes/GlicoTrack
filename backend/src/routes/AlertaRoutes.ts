import express = require('express');

const router = express.Router();

const Alerta = require('../models/alerta');
const {
  verifyToken,
  verifyTokenByRole,
  buildPacienteDocumentFilter,
  canAccessPacienteId
} = require('../middleware/auth');
const { generateDailyPatientAlerts } = require('../services/alertService');

// Criar alerta
router.post('/', verifyTokenByRole(['admin', 'medico']), async (req, res) => {
  try {
    const canAccess = await canAccessPacienteId((req as any).user, req.body.pacienteId);

    if (!canAccess) {
      return res.status(403).json({ error: 'Sem permissao para criar alerta para este paciente' });
    }

    const alerta = new Alerta(req.body);

    await alerta.save();

    res.status(201).json({
      message: 'Alerta criado',
      data: alerta
    });
  } catch (error) {
    res.status(400).json({
      error: (error as Error).message
    });
  }
});

// Buscar todos
router.get('/', verifyToken, async (req, res) => {
  try {
    const filter = await buildPacienteDocumentFilter((req as any).user);

    if (!filter) {
      return res.status(403).json({ error: 'Sem permissao para consultar alertas' });
    }

    const alertas = await Alerta.find(filter)
  .populate({
    path: 'pacienteId',
    populate: {
      path: 'userId',
      select: 'nome name email'
    }
  });

    res.json(alertas);
  } catch (error) {
    res.status(500).json({
      error: (error as Error).message
    });
  }
});

// Gerar alertas automaticos do dia para um paciente
router.post('/gerar/:pacienteId', verifyTokenByRole(['admin', 'medico']), async (req, res) => {
  try {
    const canAccess = await canAccessPacienteId((req as any).user, req.params.pacienteId);

    if (!canAccess) {
      return res.status(403).json({ error: 'Sem permissao para gerar alertas para este paciente' });
    }

    const alertasGerados = await generateDailyPatientAlerts(req.params.pacienteId, req.body?.data);

    res.json({
      message: 'Verificacao de alertas concluida',
      totalGerados: alertasGerados.length,
      data: alertasGerados
    });
  } catch (error) {
    res.status(400).json({
      error: (error as Error).message
    });
  }
});

// Buscar por ID
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const alerta = await Alerta.findById(req.params.id)
  .populate({
    path: 'pacienteId',
    populate: {
      path: 'userId',
      select: 'nome name email'
    }
  });

    if (!alerta) {
      return res.status(404).json({
        error: 'Alerta nao encontrado'
      });
    }

    const pacienteId = String((alerta.pacienteId as any)._id || alerta.pacienteId);
    const canAccess = await canAccessPacienteId((req as any).user, pacienteId);

    if (!canAccess) {
      return res.status(403).json({ error: 'Sem permissao para consultar este alerta' });
    }

    res.json(alerta);
  } catch (error) {
    res.status(500).json({
      error: (error as Error).message
    });
  }
});

// Atualizar
router.put('/:id', verifyTokenByRole(['admin', 'medico']), async (req, res) => {
  try {
    const existingAlerta = await Alerta.findById(req.params.id);

    if (!existingAlerta) {
      return res.status(404).json({
        error: 'Alerta nao encontrado'
      });
    }

    const canAccess = await canAccessPacienteId((req as any).user, String(existingAlerta.pacienteId));

    if (!canAccess) {
      return res.status(403).json({ error: 'Sem permissao para atualizar este alerta' });
    }

    delete req.body.pacienteId;

    const alerta = await Alerta.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    res.json({
      message: 'Alerta atualizado',
      data: alerta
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
    const existingAlerta = await Alerta.findById(req.params.id);

    if (!existingAlerta) {
      return res.status(404).json({
        error: 'Alerta nao encontrado'
      });
    }

    const canAccess = await canAccessPacienteId((req as any).user, String(existingAlerta.pacienteId));

    if (!canAccess) {
      return res.status(403).json({ error: 'Sem permissao para apagar este alerta' });
    }

    await Alerta.findByIdAndDelete(req.params.id);

    res.json({
      message: 'Alerta apagado'
    });
  } catch (error) {
    res.status(500).json({
      error: (error as Error).message
    });
  }
});

module.exports = router;

import express = require('express');
import mongoose = require('mongoose');
const router = express.Router();

const Paciente = require('../models/paciente');
const Medico = require('../models/medico');
const User = require('../models/user');
const Refeicao = require('../models/refeicoes');
const InsulinaAdministracao = require('../models/insulinaAdministracao');
const AtividadeFisica = require('../models/atividadeFisica');
const Alerta = require('../models/alerta');
const PlanoRefeicoes = require('../models/planoRefeicoes');
const AvaliacaoNutricional = require('../models/avaliacaoNutricional');
const {
  verifyToken,
  verifyTokenByRole,
  buildPacienteAccessFilter,
  canAccessPacienteId
} = require('../middleware/auth');

// Criar paciente
router.post('/', verifyTokenByRole(['admin']), async (req, res) => {
  try {
    const { tipoDiabetes: _tipoDiabetes, ...dadosPaciente } = req.body;
    const paciente = new Paciente(dadosPaciente);
    await paciente.save();

    res.status(201).json(paciente);
  } catch (error) {
    res.status(400).json({ error: (error as Error).message });
  }
});

// Buscar todos os pacientes
router.get('/', verifyToken, async (req, res) => {
  try {
    const filter = await buildPacienteAccessFilter((req as any).user);

    if (!filter) {
      return res.status(403).json({ error: 'Sem paciente ou medico associado' });
    }

    const pacientes = await Paciente.find(filter)
      .populate('userId')
      .populate('medicoId');

    res.json(pacientes);
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

// Buscar historico completo do paciente
router.get('/:id/historico', verifyToken, async (req, res) => {
  try {
    const canAccess = await canAccessPacienteId((req as any).user, req.params.id);

    if (!canAccess) {
      return res.status(403).json({ error: 'Sem permissao para consultar o historico deste paciente' });
    }

    const paciente = await Paciente.findById(req.params.id)
      .populate('userId')
      .populate('medicoId');

    if (!paciente) {
      return res.status(404).json({ message: 'Paciente nao encontrado' });
    }

    const [
      refeicoes,
      insulina,
      atividadesFisicas,
      alertas,
      planosRefeicoes,
      avaliacoesNutricionais
    ] = await Promise.all([
      Refeicao.find({ pacienteId: req.params.id })
        .populate('alimentos.alimentoId')
        .sort({ dataHora: -1 }),
      InsulinaAdministracao.find({ pacienteId: req.params.id })
        .sort({ dataHora: -1 }),
      AtividadeFisica.find({ pacienteId: req.params.id })
        .sort({ dataHora: -1 }),
      Alerta.find({ pacienteId: req.params.id })
        .sort({ dataHora: -1 }),
      PlanoRefeicoes.find({ pacienteId: req.params.id })
        .populate('criadoPor')
        .populate('refeicoesPlaneadas')
        .sort({ dataInicio: -1 }),
      AvaliacaoNutricional.find({ pacienteId: req.params.id })
        .populate('refeicaoId')
        .sort({ dataHora: -1 })
    ]);

    res.json({
      paciente,
      refeicoes,
      insulina,
      atividadesFisicas,
      alertas,
      planosRefeicoes,
      avaliacoesNutricionais
    });
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});
// Buscar perfil do paciente autenticado
router.get('/perfil', verifyTokenByRole(['paciente']), async (req, res) => {
  try {
    const paciente = await Paciente.findOne({ userId: (req as any).user.id })
      .populate('userId')
      .populate({
        path: 'medicoId',
        populate: { path: 'userId' }
      });

    if (!paciente) {
      return res.status(404).json({ error: 'Perfil de paciente não encontrado' });
    }

    res.json(paciente);
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

// Atualizar perfil do paciente autenticado
router.put('/perfil', verifyTokenByRole(['paciente']), async (req, res) => {
  try {
    const paciente = await Paciente.findOne({ userId: (req as any).user.id });

    if (!paciente) {
      return res.status(404).json({ error: 'Perfil de paciente não encontrado' });
    }

    delete req.body.medicoId;
    delete req.body.userId;

    Object.assign(paciente, req.body);
    await paciente.save();

    const pacienteAtualizado = await Paciente.findById(paciente._id)
      .populate('userId')
      .populate({
        path: 'medicoId',
        populate: { path: 'userId' }
      });

    res.json(pacienteAtualizado);
  } catch (error) {
    res.status(400).json({ error: (error as Error).message });
  }
});
// Buscar paciente por ID
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const canAccess = await canAccessPacienteId((req as any).user, req.params.id);

    if (!canAccess) {
      return res.status(403).json({ error: 'Sem permissao para consultar este paciente' });
    }

    const paciente = await Paciente.findById(req.params.id)
      .populate('userId')
      .populate('medicoId');

    if (!paciente) {
      return res.status(404).json({ message: 'Paciente não encontrado' });
    }

    res.json(paciente);
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

// Atualizar paciente
router.put('/:id', verifyTokenByRole(['admin', 'paciente']), async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'ID de paciente invalido' });
    }

    let paciente = await Paciente.findOne({
      $or: [{ _id: req.params.id }, { userId: req.params.id }]
    });

    if (!paciente) {
      const user = await User.findOne({ _id: req.params.id, role: 'paciente' });

      if (!user || (req as any).user.role !== 'admin') {
        return res.status(404).json({
          message: 'Paciente nao encontrado. O utilizador indicado nao possui perfil Paciente.'
        });
      }

      paciente = new Paciente({ userId: user._id });
    }

    const canAccess = await canAccessPacienteId((req as any).user, String(paciente._id));

    if (!canAccess) {
      return res.status(403).json({ error: 'Sem permissao para atualizar este paciente' });
    }

    delete req.body.tipoDiabetes;

    if ((req as any).user.role === 'paciente') {
      delete req.body.medicoId;
    }

    if (req.body.medicoId !== undefined && req.body.medicoId !== null) {
      if (!mongoose.isValidObjectId(req.body.medicoId)) {
        return res.status(400).json({ error: 'ID de medico invalido' });
      }

      const medico = await Medico.findOne({
        $or: [{ _id: req.body.medicoId }, { userId: req.body.medicoId }]
      });

      if (!medico) {
        return res.status(404).json({
          message: 'Medico nao encontrado. Use o _id do documento Medico ou o userId associado.'
        });
      }

      req.body.medicoId = medico._id;
    }

    Object.assign(paciente, req.body);
    await paciente.save();

    const pacienteAtualizado = await Paciente.findById(paciente._id)
      .populate('userId')
      .populate({
        path: 'medicoId',
        populate: { path: 'userId'}
      });

    res.json(pacienteAtualizado);
  } catch (error) {
    res.status(400).json({ error: (error as Error).message });
  }
});

// Apagar paciente
router.delete('/:id', verifyTokenByRole(['admin']), async (req, res) => {
  try {
    const paciente = await Paciente.findByIdAndDelete(req.params.id);

    if (!paciente) {
      return res.status(404).json({ message: 'Paciente não encontrado' });
    }

    res.json({ message: 'Paciente apagado com sucesso' });
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

module.exports = router;

import express = require('express');
const router = express.Router();

const Paciente = require('../models/paciente');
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
    const paciente = new Paciente(req.body);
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
    const canAccess = await canAccessPacienteId((req as any).user, req.params.id);

    if (!canAccess) {
      return res.status(403).json({ error: 'Sem permissao para atualizar este paciente' });
    }

    const paciente = await Paciente.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    if (!paciente) {
      return res.status(404).json({ message: 'Paciente não encontrado' });
    }

    res.json(paciente);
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

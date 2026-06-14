import express = require('express');

const router = express.Router();

const Refeicao = require('../models/refeicoes');
const {
  verifyToken,
  verifyTokenByRole,
  buildPacienteDocumentFilter,
  canAccessPacienteId,
  getOwnPacienteId
} = require('../middleware/auth');
const { generateMealAlerts } = require('../services/alertService');
const { sincronizarAlertasPlanoDiario } = require('../services/alertasPlanoDiario');
const { calcularRefeicao } = require('../services/mealNutrition.service');

const dadosEditaveis = (body: any) => ({
  tipoRefeicao: body.tipoRefeicao,
  ...(body.dataHora ? { dataHora: body.dataHora } : {}),
  ...(body.glicemiaAntesRefeicao !== undefined && body.glicemiaAntesRefeicao !== null && body.glicemiaAntesRefeicao !== ''
    ? { glicemiaAntesRefeicao: body.glicemiaAntesRefeicao }
    : {}),
  observacoes: String(body.observacoes || '').trim()
});

// Criar refeição
router.post('/', verifyTokenByRole(['admin', 'paciente']), async (req, res) => {

  try {
    if ((req as any).user.role === 'paciente') {
      const pacienteId = await getOwnPacienteId((req as any).user);

      if (!pacienteId) {
        return res.status(403).json({ error: 'Paciente nao associado ao utilizador' });
      }

      req.body.pacienteId = pacienteId;
    }

    const calculada = await calcularRefeicao(req.body.alimentos);
    const refeicao = new Refeicao({
      ...dadosEditaveis(req.body),
      pacienteId: req.body.pacienteId,
      ...calculada
    });

    await refeicao.save();
    const alertasGerados = await generateMealAlerts(refeicao);
    const alertasPlanoDiario = await sincronizarAlertasPlanoDiario(String(refeicao.pacienteId), refeicao.dataHora);

    res.status(201).json({
      message: 'Refeição criada com sucesso',
      data: refeicao,
      alertasGerados,
      alertasPlanoDiario
    });

  } catch (error) {

    res.status(400).json({
      error: (error as Error).message
    });

  }

});


// Buscar todas as refeições
router.get('/', verifyToken, async (req, res) => {

  try {
    const filter = await buildPacienteDocumentFilter((req as any).user);

    if (!filter) {
      return res.status(403).json({ error: 'Sem permissao para consultar refeicoes' });
    }

    const refeicoes = await Refeicao.find(filter)
      .populate('pacienteId')
      .populate('alimentos.alimentoId');

    res.json(refeicoes);

  } catch (error) {

    res.status(500).json({
      error: (error as Error).message
    });

  }

});


// Buscar refeição por ID
router.get('/:id', verifyToken, async (req, res) => {

  try {

    const refeicao = await Refeicao.findById(req.params.id)
      .populate('pacienteId')
      .populate('alimentos.alimentoId');

    if (!refeicao) {

      return res.status(404).json({
        error: 'Refeição não encontrada'
      });

    }

    const pacienteId = String((refeicao.pacienteId as any)._id || refeicao.pacienteId);
    const canAccess = await canAccessPacienteId((req as any).user, pacienteId);

    if (!canAccess) {
      return res.status(403).json({ error: 'Sem permissao para consultar esta refeicao' });
    }

    res.json(refeicao);

  } catch (error) {

    res.status(500).json({
      error: (error as Error).message
    });

  }

});


// Atualizar refeição
router.put('/:id', verifyTokenByRole(['admin', 'paciente']), async (req, res) => {

  try {
    const existingRefeicao = await Refeicao.findById(req.params.id);

    if (!existingRefeicao) {
      return res.status(404).json({
        error: 'RefeiÃ§Ã£o nÃ£o encontrada'
      });
    }

    const canAccess = await canAccessPacienteId((req as any).user, String(existingRefeicao.pacienteId));

    if (!canAccess) {
      return res.status(403).json({ error: 'Sem permissao para atualizar esta refeicao' });
    }

    if ((req as any).user.role === 'paciente') {
      delete req.body.pacienteId;
    }

    const dataHoraAnterior = existingRefeicao.dataHora;
    const calculada = await calcularRefeicao(req.body.alimentos);
    Object.assign(existingRefeicao, dadosEditaveis(req.body), calculada);
    const refeicao = await existingRefeicao.save();

    if (!refeicao) {

      return res.status(404).json({
        error: 'Refeição não encontrada'
      });

    }

    await sincronizarAlertasPlanoDiario(String(refeicao.pacienteId), dataHoraAnterior);
    if (new Date(refeicao.dataHora).toISOString().slice(0, 10) !== new Date(dataHoraAnterior).toISOString().slice(0, 10)) {
      await sincronizarAlertasPlanoDiario(String(refeicao.pacienteId), refeicao.dataHora);
    }
    await generateMealAlerts(refeicao);

    res.json({
      message: 'Refeição atualizada',
      data: refeicao
    });

  } catch (error) {

    res.status(400).json({
      error: (error as Error).message
    });

  }

});


// Apagar refeição
router.delete('/:id', verifyTokenByRole(['admin', 'paciente']), async (req, res) => {

  try {
    const existingRefeicao = await Refeicao.findById(req.params.id);

    if (!existingRefeicao) {
      return res.status(404).json({
        error: 'RefeiÃ§Ã£o nÃ£o encontrada'
      });
    }

    const canAccess = await canAccessPacienteId((req as any).user, String(existingRefeicao.pacienteId));

    if (!canAccess) {
      return res.status(403).json({ error: 'Sem permissao para apagar esta refeicao' });
    }

    const refeicao = await Refeicao.findByIdAndDelete(req.params.id);

    if (!refeicao) {

      return res.status(404).json({
        error: 'Refeição não encontrada'
      });

    }

    await sincronizarAlertasPlanoDiario(String(refeicao.pacienteId), refeicao.dataHora);

    res.json({
      message: 'Refeição apagada'
    });

  } catch (error) {

    res.status(500).json({
      error: (error as Error).message
    });

  }

});

module.exports = router;

import express = require('express');

const router = express.Router();

const InsulinaAdministracao = require('../models/insulinaAdministracao');
const {
  verifyToken,
  verifyTokenByRole,
  buildPacienteDocumentFilter,
  canAccessPacienteId,
  getOwnPacienteId
} = require('../middleware/auth');


// Criar administração de insulina
router.post('/', verifyTokenByRole(['admin', 'paciente']), async (req, res) => {

  try {
    if ((req as any).user.role === 'paciente') {
      const pacienteId = await getOwnPacienteId((req as any).user);

      if (!pacienteId) {
        return res.status(403).json({ error: 'Paciente nao associado ao utilizador' });
      }

      req.body.pacienteId = pacienteId;
    }

    const insulina = new InsulinaAdministracao(req.body);

    await insulina.save();

    res.status(201).json({
      message: 'Administração de insulina criada com sucesso',
      data: insulina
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
      return res.status(403).json({ error: 'Sem permissao para consultar insulina' });
    }

    const insulinas = await InsulinaAdministracao.find(filter)
      .populate('pacienteId')
      .sort({ dataHora: -1 });

    res.json(insulinas);

  } catch (error) {

    res.status(500).json({
      error: (error as Error).message
    });

  }

});


// Buscar administracoes de um paciente, respeitando as permissoes do utilizador autenticado
router.get('/paciente/:pacienteId', verifyToken, async (req, res) => {
  try {
    const canAccess = await canAccessPacienteId((req as any).user, req.params.pacienteId);

    if (!canAccess) {
      return res.status(403).json({ error: 'Sem permissao para consultar este paciente' });
    }

    const insulinas = await InsulinaAdministracao.find({ pacienteId: req.params.pacienteId })
      .sort({ dataHora: -1 });

    return res.json(insulinas);
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});


// Buscar por ID
router.get('/:id', verifyToken, async (req, res) => {

  try {

    const insulina = await InsulinaAdministracao.findById(req.params.id)
      .populate('pacienteId');

    if (!insulina) {

      return res.status(404).json({
        error: 'Registo não encontrado'
      });

    }

    const pacienteId = String((insulina.pacienteId as any)._id || insulina.pacienteId);
    const canAccess = await canAccessPacienteId((req as any).user, pacienteId);

    if (!canAccess) {
      return res.status(403).json({ error: 'Sem permissao para consultar este registo' });
    }

    res.json(insulina);

  } catch (error) {

    res.status(500).json({
      error: (error as Error).message
    });

  }

});


// Atualizar
router.put('/:id', verifyTokenByRole(['admin', 'paciente']), async (req, res) => {

  try {
    const existingInsulina = await InsulinaAdministracao.findById(req.params.id);

    if (!existingInsulina) {
      return res.status(404).json({
        error: 'Registo nÃ£o encontrado'
      });
    }

    const canAccess = await canAccessPacienteId((req as any).user, String(existingInsulina.pacienteId));

    if (!canAccess) {
      return res.status(403).json({ error: 'Sem permissao para atualizar este registo' });
    }

    if ((req as any).user.role === 'paciente') {
      delete req.body.pacienteId;
    }

    const insulina = await InsulinaAdministracao.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!insulina) {

      return res.status(404).json({
        error: 'Registo não encontrado'
      });

    }

    res.json({
      message: 'Registo atualizado',
      data: insulina
    });

  } catch (error) {

    res.status(400).json({
      error: (error as Error).message
    });

  }

});


// Apagar
router.delete('/:id', verifyTokenByRole(['admin', 'paciente']), async (req, res) => {

  try {
    const existingInsulina = await InsulinaAdministracao.findById(req.params.id);

    if (!existingInsulina) {
      return res.status(404).json({
        error: 'Registo nÃ£o encontrado'
      });
    }

    const canAccess = await canAccessPacienteId((req as any).user, String(existingInsulina.pacienteId));

    if (!canAccess) {
      return res.status(403).json({ error: 'Sem permissao para apagar este registo' });
    }

    const insulina = await InsulinaAdministracao.findByIdAndDelete(req.params.id);

    if (!insulina) {

      return res.status(404).json({
        error: 'Registo não encontrado'
      });

    }

    res.json({
      message: 'Registo apagado'
    });

  } catch (error) {

    res.status(500).json({
      error: (error as Error).message
    });

  }

});

module.exports = router;

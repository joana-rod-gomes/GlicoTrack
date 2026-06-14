import express = require('express');

const router = express.Router();

const Medico = require('../models/medico');
const { verifyTokenByRole } = require('../middleware/auth');


// Criar médico
router.post('/', verifyTokenByRole(['admin']), async (req, res) => {
  try {

    const medico = new Medico(req.body);

    await medico.save();

    res.status(201).json({
      message: 'Médico criado com sucesso',
      data: medico
    });

  } catch (error) {

    res.status(400).json({
      error: (error as Error).message
    });

  }
});


// Buscar todos os médicos
router.get('/', verifyTokenByRole(['admin']), async (req, res) => {
  try {

    const medicos = await Medico.find()
      .populate('userId');

    res.json(medicos);

  } catch (error) {

    res.status(500).json({
      error: (error as Error).message
    });

  }
});


// Buscar médico por ID
router.get('/:id', verifyTokenByRole(['admin']), async (req, res) => {
  try {

    const medico = await Medico.findById(req.params.id)
      .populate('userId');

    if (!medico) {
      return res.status(404).json({
        error: 'Médico não encontrado'
      });
    }

    res.json(medico);

  } catch (error) {

    res.status(500).json({
      error: (error as Error).message
    });

  }
});


// Atualizar médico
router.put('/:id', verifyTokenByRole(['admin']), async (req, res) => {
  try {

    const medico = await Medico.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!medico) {
      return res.status(404).json({
        error: 'Médico não encontrado'
      });
    }

    res.json({
      message: 'Médico atualizado',
      data: medico
    });

  } catch (error) {

    res.status(400).json({
      error: (error as Error).message
    });

  }
});


// Apagar médico
router.delete('/:id', verifyTokenByRole(['admin']), async (req, res) => {
  try {

    const medico = await Medico.findByIdAndDelete(req.params.id);

    if (!medico) {
      return res.status(404).json({
        error: 'Médico não encontrado'
      });
    }

    res.json({
      message: 'Médico apagado'
    });

  } catch (error) {

    res.status(500).json({
      error: (error as Error).message
    });

  }
});

module.exports = router;

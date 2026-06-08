import express = require('express');
const router = express.Router();

const Alimento = require('../models/alimentos');
const { verifyToken, verifyTokenByRole } = require('../middleware/auth');

router.post('/', verifyTokenByRole(['admin']), async (req, res) => {
  try {
    const alimento = new Alimento(req.body);
    await alimento.save();
    res.status(201).json(alimento);
  } catch (error) {
    res.status(400).json({ error: (error as Error).message });
  }
});

router.get('/', verifyToken, async (req, res) => {
  try {
    const alimentos = await Alimento.find();
    res.json(alimentos);
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

router.get('/:id', verifyToken, async (req, res) => {
  try {
    const alimento = await Alimento.findById(req.params.id);

    if (!alimento) {
      return res.status(404).json({ message: 'Alimento não encontrado' });
    }

    res.json(alimento);
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

router.put('/:id', verifyTokenByRole(['admin']), async (req, res) => {
  try {
    const alimento = await Alimento.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    if (!alimento) {
      return res.status(404).json({ message: 'Alimento não encontrado' });
    }

    res.json(alimento);
  } catch (error) {
    res.status(400).json({ error: (error as Error).message });
  }
});

router.delete('/:id', verifyTokenByRole(['admin']), async (req, res) => {
  try {
    const alimento = await Alimento.findByIdAndDelete(req.params.id);

    if (!alimento) {
      return res.status(404).json({ message: 'Alimento não encontrado' });
    }

    res.json({ message: 'Alimento apagado com sucesso' });
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

module.exports = router;

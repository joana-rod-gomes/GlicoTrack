import express = require('express');
import path = require('path');
const router = express.Router();

const Alimento = require('../models/alimentos');
const { verifyToken, verifyTokenByRole } = require('../middleware/auth');
const { importarAlimentosInsa } = require('../services/insaFoodImport.service');

const regexSegura = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const pesquisar = async (req: express.Request) => {
  const filter: any = { ativo: { $ne: false } };
  const query = String(req.query.query || '').trim();
  const categoria = String(req.query.categoria || '').trim();
  const classificacao = String(req.query.classificacao || '').trim();
  const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);

  if (query) filter.nome = { $regex: regexSegura(query), $options: 'i' };
  if (categoria) filter.categoria = categoria;
  if (['verde', 'amarelo', 'vermelho'].includes(classificacao)) filter.classificacaoDiabetes = classificacao;

  return Alimento.find(filter).sort({ nome: 1 }).limit(limit);
};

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
    const alimentos = await pesquisar(req);
    res.json(alimentos);
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

router.get('/search', verifyToken, async (req, res) => {
  try {
    res.json(await pesquisar(req));
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

router.get('/sugestoes', verifyToken, async (req, res) => {
  try {
    const categoria = String(req.query.categoria || '').trim();
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 30);
    const base = { ativo: { $ne: false }, ...(categoria ? { categoria } : {}) };
    const verdes = await Alimento.find({ ...base, classificacaoDiabetes: 'verde' }).sort({ nome: 1 }).limit(limit);
    const restantes = Math.max(0, limit - verdes.length);
    const amarelos = restantes
      ? await Alimento.find({ ...base, classificacaoDiabetes: 'amarelo' }).sort({ nome: 1 }).limit(restantes)
      : [];
    res.json([...verdes, ...amarelos]);
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

router.post('/import-insa', verifyTokenByRole(['admin']), async (_req, res) => {
  try {
    const filePath = process.env.INSA_XLSX_PATH || path.resolve(__dirname, '../../data/insa_tca.xlsx');
    const resultado = await importarAlimentosInsa(filePath);
    res.json({ message: 'Importação INSA concluída.', data: resultado });
  } catch (error) {
    res.status(400).json({ error: `Não foi possível importar o Excel INSA: ${(error as Error).message}` });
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
      { new: true, runValidators: true }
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

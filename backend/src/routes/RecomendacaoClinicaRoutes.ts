import express = require('express');

const router = express.Router();
const RecomendacaoClinica = require('../models/recomendacaoClinica');
const { verifyTokenByRole, canAccessPacienteId, getMedicoForUser } = require('../middleware/auth');
const requireMedico = verifyTokenByRole(['medico']);

const mapRecomendacao = (item: any) => ({
  id: String(item._id),
  pacienteId: String(item.pacienteId),
  objetivo: item.objetivo,
  limiteCaloriasDiarias: item.limiteCaloriasDiarias,
  limiteHidratosCarbonoDiarios: item.limiteHidratosCarbonoDiarios,
  limiteAcucaresDiarios: item.limiteAcucaresDiarios,
  recomendacoesGerais: item.recomendacoesGerais,
  observacoesClinicas: item.observacoesClinicas || '',
  ativo: Boolean(item.ativo),
  data: item.createdAt
});

router.get('/paciente/:pacienteId', requireMedico, async (req, res) => {
  try {
    if (!(await canAccessPacienteId((req as any).user, req.params.pacienteId))) {
      return res.status(404).json({ error: 'Paciente nao encontrado' });
    }
    const medico = await getMedicoForUser((req as any).user.id);
    if (!medico) return res.status(404).json({ error: 'Medico nao encontrado' });

    const itens = await RecomendacaoClinica.find({
      pacienteId: req.params.pacienteId,
      medicoId: medico._id
    }).sort({ createdAt: -1 });
    return res.json(itens.map(mapRecomendacao));
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

router.post('/paciente/:pacienteId', requireMedico, async (req, res) => {
  try {
    if (!(await canAccessPacienteId((req as any).user, req.params.pacienteId))) {
      return res.status(404).json({ error: 'Paciente nao encontrado' });
    }
    const medico = await getMedicoForUser((req as any).user.id);
    if (!medico) return res.status(404).json({ error: 'Medico nao encontrado' });

    const objetivo = String(req.body?.objetivo || '').trim();
    const recomendacoesGerais = String(req.body?.recomendacoesGerais || '').trim();
    if (!objetivo || !recomendacoesGerais) {
      return res.status(400).json({ error: 'Objetivo e recomendacoes gerais sao obrigatorios' });
    }

    const item = await RecomendacaoClinica.create({
      pacienteId: req.params.pacienteId,
      medicoId: medico._id,
      objetivo,
      limiteCaloriasDiarias: req.body.limiteCaloriasDiarias || undefined,
      limiteHidratosCarbonoDiarios: req.body.limiteHidratosCarbonoDiarios || undefined,
      limiteAcucaresDiarios: req.body.limiteAcucaresDiarios || undefined,
      recomendacoesGerais,
      observacoesClinicas: String(req.body?.observacoesClinicas || '').trim(),
      ativo: req.body.ativo !== false
    });
    return res.status(201).json(mapRecomendacao(item));
  } catch (error) {
    return res.status(400).json({ error: (error as Error).message });
  }
});

module.exports = router;

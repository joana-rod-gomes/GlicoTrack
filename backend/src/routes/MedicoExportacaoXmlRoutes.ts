import express = require('express');
import path = require('path');

const router = express.Router();
const Paciente = require('../models/paciente');
const Refeicao = require('../models/refeicoes');
const Insulina = require('../models/insulinaAdministracao');
const Atividade = require('../models/atividadeFisica');
const Alerta = require('../models/alerta');
const Plano = require('../models/planoRefeicoes');
const { verifyTokenByRole, getMedicoForUser, canAccessPacienteId } = require('../middleware/auth');
const { buildGlycoTrackExportXml } = require('../xml/glycoTrackExportXml');
const { validateGlycoTrackExportXml } = require('../xml/validateGlycoTrackExportXml');

const requireMedico = verifyTokenByRole(['medico']);
const xsdPath = path.resolve(__dirname, '../xsd/glycotrack-export.xsd');
const tipos = ['todos', 'refeicoes', 'insulina', 'atividade', 'alertas', 'planos'];

const dateFilter = (dataInicio?: string, dataFim?: string) => {
  const filter: any = {};
  if (dataInicio) filter.$gte = new Date(`${dataInicio}T00:00:00.000Z`);
  if (dataFim) filter.$lte = new Date(`${dataFim}T23:59:59.999Z`);
  return Object.keys(filter).length ? filter : undefined;
};

const getPacienteAcessivel = async (pacienteId: string, user: any) => {
  const paciente = await Paciente.findById(pacienteId).populate('userId', 'name email');
  if (!paciente) return { status: 404, paciente: null };
  if (!(await canAccessPacienteId(user, pacienteId))) return { status: 403, paciente: null };
  return { status: 200, paciente };
};

router.get('/pacientes', requireMedico, async (req, res) => {
  try {
    const medico = await getMedicoForUser((req as any).user.id);
    if (!medico) return res.status(404).json({ error: 'Médico não encontrado' });
    const pacientes = await Paciente.find({ medicoId: medico._id }).populate('userId', 'name email');
    return res.json(pacientes.map((item: any) => ({
      id: String(item._id),
      nome: item.userId?.name || 'Paciente',
      email: item.userId?.email || ''
    })));
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

router.post('/gerar', requireMedico, async (req, res) => {
  try {
    const pacienteId = String(req.body?.pacienteId || '');
    const tipoDados = String(req.body?.tipoDados || '');
    if (!pacienteId || !tipos.includes(tipoDados)) return res.status(400).json({ error: 'Paciente e tipo de dados são obrigatórios' });
    if (req.body.dataInicio && req.body.dataFim && req.body.dataInicio > req.body.dataFim) {
      return res.status(400).json({ error: 'A data de início não pode ser posterior à data de fim' });
    }

    const access = await getPacienteAcessivel(pacienteId, (req as any).user);
    if (!access.paciente) return res.status(access.status).json({ error: access.status === 403 ? 'Sem permissão para exportar este paciente' : 'Paciente não encontrado' });

    const range = dateFilter(req.body.dataInicio, req.body.dataFim);
    const clinicalFilter = (field: string) => ({ pacienteId, ...(range ? { [field]: range } : {}) });
    const include = (type: string) => tipoDados === 'todos' || tipoDados === type;
    const [refeicoes, insulinas, atividades, alertas, planos] = await Promise.all([
      include('refeicoes') ? Refeicao.find(clinicalFilter('dataHora')).sort({ dataHora: -1 }) : [],
      include('insulina') ? Insulina.find(clinicalFilter('dataHora')).sort({ dataHora: -1 }) : [],
      include('atividade') ? Atividade.find(clinicalFilter('dataHora')).sort({ dataHora: -1 }) : [],
      include('alertas') ? Alerta.find(clinicalFilter('dataHora')).sort({ dataHora: -1 }) : [],
      include('planos') ? Plano.find(clinicalFilter('dataInicio')).sort({ dataInicio: -1 }) : []
    ]);
    const dataGeracao = new Date();
    const xml = buildGlycoTrackExportXml({
      paciente: access.paciente, tipoDados, dataInicio: req.body.dataInicio, dataFim: req.body.dataFim,
      dataGeracao, refeicoes, insulinas, atividades, alertas, planos
    });

    return res.json({
      xml,
      pacienteNome: access.paciente.userId?.name || 'Paciente',
      tipoDados,
      dataInicio: req.body.dataInicio || '',
      dataFim: req.body.dataFim || '',
      dataGeracao: dataGeracao.toISOString(),
      semDados: refeicoes.length + insulinas.length + atividades.length + alertas.length + planos.length === 0
    });
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

router.post('/validar', requireMedico, (req, res) => {
  const xml = String(req.body?.xml || '');
  if (!xml) return res.status(400).json({ error: 'XML obrigatório' });
  const validation = validateGlycoTrackExportXml(xml, xsdPath);
  return res.json({ valido: validation.valid, mensagens: validation.errors });
});

router.get('/xsd', requireMedico, (_req, res) => {
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="glycotrack-export.xsd"');
  return res.sendFile(xsdPath);
});

module.exports = router;

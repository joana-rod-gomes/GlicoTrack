import express = require('express');
import path = require('path');

const router = express.Router();

const Paciente = require('../models/paciente');
const Refeicao = require('../models/refeicoes');
const InsulinaAdministracao = require('../models/insulinaAdministracao');
const AtividadeFisica = require('../models/atividadeFisica');
const Alerta = require('../models/alerta');
const PlanoRefeicoes = require('../models/planoRefeicoes');
const AvaliacaoNutricional = require('../models/avaliacaoNutricional');

const { verifyToken, canAccessPacienteId } = require('../middleware/auth');
const { buildPatientReportXml } = require('../xml/patientReportXml');
const { validateXmlAgainstPatientReportXsd } = require('../xml/validateXml');

router.get('/paciente/:id/xml', verifyToken, async (req, res) => {
  try {
    const canAccess = await canAccessPacienteId((req as any).user, req.params.id);

    if (!canAccess) {
      return res.status(403).json({ error: 'Sem permissao para exportar este paciente' });
    }

    const paciente = await Paciente.findById(req.params.id)
      .populate('userId')
      .populate('medicoId');

    if (!paciente) {
      return res.status(404).json({ error: 'Paciente nao encontrado' });
    }

    const [refeicoes, insulinas, atividades, alertas, planosRefeicoes, avaliacoesNutricionais] = await Promise.all([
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

    const xml = buildPatientReportXml({
      paciente,
      refeicoes,
      insulinas,
      atividades,
      alertas,
      planosRefeicoes,
      avaliacoesNutricionais
    });

    const xsdPath = path.resolve(__dirname, '../xsd/patient-report.xsd');
    const validation = validateXmlAgainstPatientReportXsd(xml, xsdPath);

    if (!validation.valid) {
      return res.status(500).json({
        error: 'XML gerado nao e valido contra o XSD',
        details: validation.errors
      });
    }

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="patient-report-${req.params.id}.xml"`);
    return res.status(200).send(xml);
  } catch (error) {
    return res.status(500).json({
      error: (error as Error).message
    });
  }
});

module.exports = router;

import express = require('express');
import path = require('path');
import multer = require('multer');

const router = express.Router();
const Paciente = require('../models/paciente');
const Refeicao = require('../models/refeicoes');
const Insulina = require('../models/insulinaAdministracao');
const Atividade = require('../models/atividadeFisica');
const Alerta = require('../models/alerta');
const Plano = require('../models/planoRefeicoes');
const { verifyTokenByRole, getMedicoForUser, canAccessPacienteId } = require('../middleware/auth');
const { buildGlycoTrackExportXml } = require('../xml/glycoTrackExportXml');
const { parseGlycoTrackImportXml } = require('../xml/glycoTrackImportXml');
const { validateGlycoTrackXmlAgainstXsd } = require('../xml/validateGlycoTrackXmlAgainstXsd');

const requireMedico = verifyTokenByRole(['medico']);
const xsdPath = path.resolve(__dirname, '../xsd/glycotrack-export.xsd');
const tipos = ['todos', 'refeicoes', 'insulina', 'atividade', 'alertas', 'planos'];
const uploadXml = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    const extensionValida = path.extname(file.originalname).toLowerCase() === '.xml';
    const tipoValido = ['application/xml', 'text/xml', 'application/octet-stream'].includes(file.mimetype);
    if (!extensionValida || !tipoValido) {
      callback(new Error('Apenas ficheiros XML são permitidos'));
      return;
    }
    callback(null, true);
  }
});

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
    const validation = validateGlycoTrackXmlAgainstXsd(xml, xsdPath);
    if (!validation.valid) {
      return res.status(500).json({
        success: false,
        validacaoXsd: false,
        message: 'XML inválido segundo o XSD.',
        errors: validation.errors.slice(0, 5)
      });
    }

    return res.json({
      success: true,
      validacaoXsd: true,
      message: 'XML validado com sucesso contra o XSD.',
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
  const validation = parseGlycoTrackImportXml(xml);
  return res.json({ valido: validation.valid, mensagens: validation.errors });
});

router.post('/validar-ficheiro', requireMedico, (req, res) => {
  uploadXml.single('ficheiro')(req, res, (uploadError: any) => {
    if (uploadError) {
      const tamanhoExcedido = uploadError.code === 'LIMIT_FILE_SIZE';
      return res.status(400).json({
        valido: false,
        mensagem: tamanhoExcedido ? 'O ficheiro XML excede o limite de 1 MB' : 'Não foi possível carregar o ficheiro XML',
        erros: [tamanhoExcedido ? 'Selecione um ficheiro XML com até 1 MB.' : uploadError.message]
      });
    }

    const ficheiro = (req as any).file as Express.Multer.File | undefined;
    if (!ficheiro) {
      return res.status(400).json({
        valido: false,
        mensagem: 'Ficheiro XML obrigatório',
        erros: ['Selecione um ficheiro .xml para validar.']
      });
    }

    try {
      const xml = ficheiro.buffer.toString('utf8').replace(/^\uFEFF/, '');
      const validation = parseGlycoTrackImportXml(xml);
      return res.json({
        valido: validation.valid,
        mensagem: validation.valid
          ? 'Ficheiro XML válido contra o XSD e as regras de importação.'
          : 'Ficheiro XML inválido segundo o XSD ou as regras de importação.',
        erros: validation.errors.slice(0, 5)
      });
    } catch (_error) {
      return res.status(400).json({
        valido: false,
        mensagem: 'Ficheiro XML inválido.',
        erros: ['Não foi possível ler ou validar o ficheiro XML.']
      });
    }
  });
});

router.post('/importar-ficheiro', requireMedico, (req, res) => {
  uploadXml.single('ficheiro')(req, res, async (uploadError: any) => {
    if (uploadError) {
      return res.status(400).json({ sucesso: false, mensagem: 'Não foi possível carregar o ficheiro XML.' });
    }

    const ficheiro = (req as any).file as Express.Multer.File | undefined;
    const pacienteId = String(req.body?.pacienteId || '');
    if (!ficheiro || !pacienteId) {
      return res.status(400).json({ sucesso: false, mensagem: 'Ficheiro XML e paciente são obrigatórios.' });
    }

    try {
      const access = await getPacienteAcessivel(pacienteId, (req as any).user);
      if (!access.paciente) {
        return res.status(access.status).json({ sucesso: false, mensagem: 'Sem permissão para importar dados para este paciente.' });
      }

      const parsed = parseGlycoTrackImportXml(ficheiro.buffer.toString('utf8').replace(/^\uFEFF/, ''));
      if (!parsed.valid || !parsed.data) {
        return res.status(400).json({
          sucesso: false,
          tipoResultado: 'xml_invalido',
          mensagem: 'Ficheiro XML inválido. Os dados não foram importados.',
          erros: parsed.errors
        });
      }

      const resumo = {
        refeicoesImportadas: 0,
        administracoesInsulinaImportadas: 0,
        atividadesImportadas: 0,
        duplicadosIgnorados: 0
      };

      for (const refeicao of parsed.data.refeicoes) {
        const duplicate = await Refeicao.exists({ pacienteId, dataHora: refeicao.dataHora, tipoRefeicao: refeicao.tipoRefeicao });
        if (duplicate) resumo.duplicadosIgnorados += 1;
        else {
          await Refeicao.create({ pacienteId, alimentos: [], ...refeicao });
          resumo.refeicoesImportadas += 1;
        }
      }

      for (const insulina of parsed.data.insulinas) {
        const duplicate = await Insulina.exists({ pacienteId, dataHora: insulina.dataHora, tipoInsulina: insulina.tipoInsulina, dose: insulina.dose });
        if (duplicate) resumo.duplicadosIgnorados += 1;
        else {
          await Insulina.create({ pacienteId, ...insulina });
          resumo.administracoesInsulinaImportadas += 1;
        }
      }

      for (const atividade of parsed.data.atividades) {
        const duplicate = await Atividade.exists({ pacienteId, dataHora: atividade.dataHora, tipoAtividade: atividade.tipoAtividade, duracaoMinutos: atividade.duracaoMinutos });
        if (duplicate) resumo.duplicadosIgnorados += 1;
        else {
          await Atividade.create({ pacienteId, ...atividade });
          resumo.atividadesImportadas += 1;
        }
      }

      const totalImportados = resumo.refeicoesImportadas
        + resumo.administracoesInsulinaImportadas
        + resumo.atividadesImportadas;
      const tipoResultado = totalImportados === 0
        ? 'sem_novos_dados'
        : resumo.duplicadosIgnorados > 0
          ? 'parcial'
          : 'sucesso';
      const mensagem = tipoResultado === 'sem_novos_dados'
        ? resumo.duplicadosIgnorados > 0
          ? 'Nenhum dado novo foi importado. Todos os registos do ficheiro já existiam na plataforma e foram ignorados como duplicados.'
          : 'Nenhum dado novo foi importado. O ficheiro não contém registos suportados para importação.'
        : tipoResultado === 'parcial'
          ? 'Dados importados com sucesso. Alguns registos duplicados foram ignorados.'
          : 'Dados importados com sucesso.';

      return res.json({ sucesso: true, tipoResultado, mensagem, resumo });
    } catch (_error) {
      return res.status(500).json({ sucesso: false, mensagem: 'Não foi possível importar os dados.' });
    }
  });
});

router.get('/xsd', requireMedico, (_req, res) => {
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="glycotrack-export.xsd"');
  return res.sendFile(xsdPath);
});

module.exports = router;

import express = require('express');

const router = express.Router();

const Paciente = require('../models/paciente');
const PlanoRefeicoes = require('../models/planoRefeicoes');
const AvaliacaoNutricional = require('../models/avaliacaoNutricional');
const { normalizarDiasPlano, calcularTotaisPlano, calcularTotaisDias, calcularMediaCaloriasPlano, somarTotais } = require('../services/planoRefeicoesEstruturado');
const { calcularEstadoPlano, estadoPlanoLabel, validarDatasPlano } = require('../services/planoRefeicoesEstado');
const { sincronizarAlertasPlanoDiario } = require('../services/alertasPlanoDiario');
const {
  verifyTokenByRole,
  buildPacienteDocumentFilter,
  canAccessPacienteId
} = require('../middleware/auth');

const requireMedico = verifyTokenByRole(['medico']);

const label = (value?: string) => {
  if (!value) return 'Não registado';
  return value.split('_').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ');
};

const escapeXml = (value: unknown) => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&apos;');

const populatePlano = (query: any) => query
  .populate({ path: 'pacienteId', populate: { path: 'userId', select: 'name email' } })
  .populate({ path: 'criadoPor', select: 'name role' })
  .populate({
    path: 'refeicoesPlaneadas',
    populate: { path: 'alimentos.alimentoId', select: 'nome' }
  });

const refeicoesEstruturadas = (plano: any) => Array.isArray(plano?.refeicoes)
  ? plano.refeicoes.map((refeicao: any) => ({
    tipo: String(refeicao?.tipo || ''),
    nome: String(refeicao?.nome || ''),
    itens: Array.isArray(refeicao?.itens)
      ? refeicao.itens.map((item: any) => ({
        alimentoId: item?.alimentoId ? String(item.alimentoId) : undefined,
        nomeAlimento: String(item?.nomeAlimento || item?.descricao || ''),
        quantidadeGramas: Number(item?.quantidadeGramas) || undefined,
        categoria: String(item?.categoria || ''),
        descricao: String(item?.descricao || ''),
        quantidade: String(item?.quantidade || ''),
        proteina: Number(item?.proteina) || 0,
        hidratos: Number(item?.hidratos) || 0,
        acucares: Number(item?.acucares) || 0,
        fibra: Number(item?.fibra) || 0,
        gordura: Number(item?.gordura) || 0,
        calorias: Number(item?.calorias) || 0,
        classificacaoDiabetes: item?.classificacaoDiabetes || 'amarelo'
      }))
      : []
  }))
  : [];

const mapItem = (item: any) => ({
  alimentoId: item?.alimentoId ? String(item.alimentoId) : undefined,
  nomeAlimento: String(item?.nomeAlimento || item?.descricao || ''),
  quantidadeGramas: Number(item?.quantidadeGramas) || 0,
  categoria: String(item?.categoria || ''),
  descricao: String(item?.descricao || ''),
  quantidade: String(item?.quantidade || ''),
  proteina: Number(item?.proteina) || 0,
  hidratos: Number(item?.hidratos) || 0,
  acucares: Number(item?.acucares) || 0,
  fibra: Number(item?.fibra) || 0,
  gordura: Number(item?.gordura) || 0,
  calorias: Number(item?.calorias) || 0,
  classificacaoDiabetes: item?.classificacaoDiabetes || 'amarelo'
});

const mapRefeicaoSemanal = (refeicao: any) => ({
  tipo: String(refeicao?.tipo || ''),
  nome: String(refeicao?.nome || ''),
  horaSugerida: String(refeicao?.horaSugerida || ''),
  observacoes: String(refeicao?.observacoes || ''),
  itens: Array.isArray(refeicao?.itens) ? refeicao.itens.map(mapItem) : [],
  totais: refeicao?.totais || somarTotais((refeicao?.itens || []).map(mapItem)),
  avaliacao: refeicao?.avaliacao || 'moderado'
});

const diasEstruturados = (plano: any) => Array.isArray(plano?.dias) && plano.dias.length
  ? plano.dias.map((dia: any) => ({
    diaSemana: String(dia.diaSemana),
    data: dia.data,
    refeicoes: (dia.refeicoes || []).map(mapRefeicaoSemanal),
    totaisDia: dia.totaisDia || {}
  }))
  : (refeicoesEstruturadas(plano).length
    ? [{ diaSemana: 'segunda', refeicoes: refeicoesEstruturadas(plano).map(mapRefeicaoSemanal), totaisDia: calcularTotaisPlano(refeicoesEstruturadas(plano)) }]
    : []);

const nomeCriador = (criadoPor: any) => {
  const nome = String(criadoPor?.name || '').trim();
  if (!nome) return 'Utilizador não disponível';
  return `${criadoPor?.role === 'medico' ? 'Dr. ' : ''}${nome}`;
};

const mapResumo = (plano: any) => {
  const estado = calcularEstadoPlano(plano.dataInicio, plano.dataFim, Boolean(plano.suspenso));
  return {
  id: String(plano._id),
  pacienteId: String(plano.pacienteId?._id || plano.pacienteId),
  pacienteNome: plano.pacienteId?.userId?.name || 'Paciente',
  nomePlano: plano.nomePlano,
  dataInicio: plano.dataInicio,
  dataFim: plano.dataFim,
  estado,
  estadoLabel: estadoPlanoLabel(estado),
  suspenso: Boolean(plano.suspenso),
  criadoPor: nomeCriador(plano.criadoPor),
  mediaCaloriasDiaria: calcularMediaCaloriasPlano(plano),
  totalCalorias: Number(plano.totais?.calorias) || calcularTotaisDias(diasEstruturados(plano)).calorias
  };
};

const mapDetalhe = async (plano: any) => {
  const refeicoes = plano.refeicoesPlaneadas || [];
  const refeicoesPlano = refeicoesEstruturadas(plano);
  const dias = diasEstruturados(plano);
  const avaliacoes = await AvaliacaoNutricional.find({
    pacienteId: plano.pacienteId?._id || plano.pacienteId,
    refeicaoId: { $in: refeicoes.map((item: any) => item._id) }
  });
  const porRefeicao = new Map(avaliacoes.map((item: any) => [String(item.refeicaoId), item]));

  return {
    ...mapResumo(plano),
    observacoes: plano.observacoes || '',
    refeicoes: refeicoesPlano,
    dias,
    totais: dias.length ? calcularTotaisDias(dias) : calcularTotaisPlano(refeicoesPlano),
    refeicoesPlaneadas: refeicoes.map((refeicao: any) => {
      const avaliacao: any = porRefeicao.get(String(refeicao._id));
      return {
        id: String(refeicao._id),
        dataHora: refeicao.dataHora,
        tipoRefeicao: label(refeicao.tipoRefeicao),
        alimentos: (refeicao.alimentos || [])
          .map((item: any) => item.nome || item.alimentoId?.nome)
          .filter(Boolean),
        calorias: refeicao.totalCalorias || 0,
        hidratosCarbono: refeicao.totalHidratosCarbono || 0,
        acucares: refeicao.totalAcucares || 0,
        avaliacao: avaliacao ? label(avaliacao.classificacao) : 'Não avaliada'
      };
    })
  };
};

const getPlanoAcessivel = async (id: string, user: any) => {
  const plano = await populatePlano(PlanoRefeicoes.findById(id));
  if (!plano) return null;

  const pacienteId = String(plano.pacienteId?._id || plano.pacienteId);
  return (await canAccessPacienteId(user, pacienteId)) ? plano : null;
};

router.get('/', requireMedico, async (req, res) => {
  try {
    const accessFilter = await buildPacienteDocumentFilter((req as any).user);
    if (!accessFilter) return res.status(404).json({ error: 'Médico não encontrado' });

    const filter: any = { ...accessFilter };
    if (req.query.pacienteId) {
      const pacienteId = String(req.query.pacienteId);
      if (!(await canAccessPacienteId((req as any).user, pacienteId))) {
        return res.status(404).json({ error: 'Paciente não encontrado' });
      }
      filter.pacienteId = pacienteId;
    }
    const planos = await populatePlano(PlanoRefeicoes.find(filter).sort({ dataInicio: -1 }));
    const resumos = planos.map(mapResumo);
    return res.json(req.query.estado ? resumos.filter((plano: any) => plano.estado === req.query.estado) : resumos);
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

router.post('/', requireMedico, async (req, res) => {
  try {
    const pacienteId = String(req.body?.pacienteId || '');
    if (!pacienteId || !(await canAccessPacienteId((req as any).user, pacienteId))) {
      return res.status(404).json({ error: 'Paciente não encontrado' });
    }

    const nomePlano = String(req.body?.nomePlano || '').trim();
    if (!nomePlano) return res.status(400).json({ error: 'O título do plano é obrigatório.' });
    validarDatasPlano(req.body.dataInicio, req.body.dataFim);
    const dias = await normalizarDiasPlano(req.body?.dias);

    const plano = await PlanoRefeicoes.create({
      pacienteId,
      criadoPor: (req as any).user.id,
      nomePlano,
      dataInicio: req.body.dataInicio,
      dataFim: req.body.dataFim,
      estado: calcularEstadoPlano(req.body.dataInicio, req.body.dataFim),
      suspenso: false,
      observacoes: req.body.observacoes || '',
      dias,
      refeicoes: [],
      totais: calcularTotaisDias(dias)
    });

    const populated = await populatePlano(PlanoRefeicoes.findById(plano._id));
    await sincronizarAlertasPlanoDiario(pacienteId, new Date());
    return res.status(201).json(await mapDetalhe(populated));
  } catch (error) {
    return res.status(400).json({ error: (error as Error).message });
  }
});

router.get('/:id/export/xml', requireMedico, async (req, res) => {
  try {
    const plano = await getPlanoAcessivel(req.params.id, (req as any).user);
    if (!plano) return res.status(404).json({ error: 'Plano de refeições não encontrado' });

    const detalhe = await mapDetalhe(plano);
    const diasXml = detalhe.dias.map((dia: any) => [
      `  <dia semana="${escapeXml(dia.diaSemana)}">`,
      ...(dia.refeicoes || []).map((refeicao: any) => [
        `    <refeicao tipo="${escapeXml(refeicao.tipo)}">`,
        `      <nome>${escapeXml(refeicao.nome)}</nome>`,
        `      <horaSugerida>${escapeXml(refeicao.horaSugerida)}</horaSugerida>`,
        `      <avaliacao>${escapeXml(refeicao.avaliacao)}</avaliacao>`,
        '      <alimentos>',
        ...(refeicao.itens || []).map((item: any) => `        <alimento id="${escapeXml(item.alimentoId)}" quantidadeGramas="${escapeXml(item.quantidadeGramas)}">${escapeXml(item.nomeAlimento)}</alimento>`),
        '      </alimentos>',
        `      <totais calorias="${escapeXml(refeicao.totais.calorias)}" hidratos="${escapeXml(refeicao.totais.hidratos)}" proteina="${escapeXml(refeicao.totais.proteina)}" gordura="${escapeXml(refeicao.totais.gordura)}" acucares="${escapeXml(refeicao.totais.acucares)}" fibra="${escapeXml(refeicao.totais.fibra)}"/>`,
        '    </refeicao>'
      ].join('\n')),
      `    <totaisDia calorias="${escapeXml(dia.totaisDia.calorias)}" hidratos="${escapeXml(dia.totaisDia.hidratos)}" proteina="${escapeXml(dia.totaisDia.proteina)}" gordura="${escapeXml(dia.totaisDia.gordura)}" acucares="${escapeXml(dia.totaisDia.acucares)}" fibra="${escapeXml(dia.totaisDia.fibra)}"/>`,
      '  </dia>'
    ].join('\n')).join('\n');
    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      `<planoRefeicoes id="${escapeXml(detalhe.id)}" pacienteId="${escapeXml(detalhe.pacienteId)}">`,
      `  <paciente>${escapeXml(detalhe.pacienteNome)}</paciente>`,
      `  <nome>${escapeXml(detalhe.nomePlano)}</nome>`,
      `  <estado>${escapeXml(detalhe.estado)}</estado>`,
      `  <observacoes>${escapeXml(detalhe.observacoes)}</observacoes>`,
      diasXml,
      '</planoRefeicoes>'
    ].join('\n');

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="plano-refeicoes-${detalhe.id}.xml"`);
    return res.send(xml);
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

router.patch('/:id/suspender', requireMedico, async (req, res) => {
  try {
    const plano = await getPlanoAcessivel(req.params.id, (req as any).user);
    if (!plano) return res.status(404).json({ error: 'Plano de refeiÃ§Ãµes nÃ£o encontrado' });

    plano.suspenso = true;
    await plano.save();
    await sincronizarAlertasPlanoDiario(String(plano.pacienteId?._id || plano.pacienteId), new Date());
    const populated = await getPlanoAcessivel(req.params.id, (req as any).user);
    return res.json(await mapDetalhe(populated));
  } catch (error) {
    return res.status(400).json({ error: (error as Error).message });
  }
});

router.patch('/:id/reativar', requireMedico, async (req, res) => {
  try {
    const plano = await getPlanoAcessivel(req.params.id, (req as any).user);
    if (!plano) return res.status(404).json({ error: 'Plano de refeiÃ§Ãµes nÃ£o encontrado' });

    plano.suspenso = false;
    await plano.save();
    await sincronizarAlertasPlanoDiario(String(plano.pacienteId?._id || plano.pacienteId), new Date());
    const populated = await getPlanoAcessivel(req.params.id, (req as any).user);
    return res.json(await mapDetalhe(populated));
  } catch (error) {
    return res.status(400).json({ error: (error as Error).message });
  }
});

router.get('/:id', requireMedico, async (req, res) => {
  try {
    const plano = await getPlanoAcessivel(req.params.id, (req as any).user);
    if (!plano) return res.status(404).json({ error: 'Plano de refeições não encontrado' });
    return res.json(await mapDetalhe(plano));
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

router.put('/:id', requireMedico, async (req, res) => {
  try {
    const plano = await getPlanoAcessivel(req.params.id, (req as any).user);
    if (!plano) return res.status(404).json({ error: 'Plano de refeições não encontrado' });

    ['nomePlano', 'dataInicio', 'dataFim', 'observacoes'].forEach((field) => {
      if (req.body[field] !== undefined) plano[field] = req.body[field] || undefined;
    });
    if (!String(plano.nomePlano || '').trim()) {
      return res.status(400).json({ error: 'O título do plano é obrigatório.' });
    }
    validarDatasPlano(plano.dataInicio, plano.dataFim);
    plano.estado = calcularEstadoPlano(plano.dataInicio, plano.dataFim, Boolean(plano.suspenso));
    if (req.body.dias !== undefined) {
      plano.dias = await normalizarDiasPlano(req.body.dias);
      plano.refeicoes = [];
      plano.totais = calcularTotaisDias(plano.dias);
    }
    await plano.save();
    await sincronizarAlertasPlanoDiario(String(plano.pacienteId?._id || plano.pacienteId), new Date());

    const populated = await getPlanoAcessivel(req.params.id, (req as any).user);
    return res.json(await mapDetalhe(populated));
  } catch (error) {
    return res.status(400).json({ error: (error as Error).message });
  }
});

router.delete('/:id', requireMedico, async (req, res) => {
  try {
    const plano = await getPlanoAcessivel(req.params.id, (req as any).user);
    if (!plano) return res.status(404).json({ error: 'Plano de refeições não encontrado' });
    const pacienteId = String(plano.pacienteId?._id || plano.pacienteId);
    await PlanoRefeicoes.deleteOne({ _id: plano._id });
    await sincronizarAlertasPlanoDiario(pacienteId, new Date());
    return res.json({ message: 'Plano semanal eliminado.' });
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

module.exports = router;

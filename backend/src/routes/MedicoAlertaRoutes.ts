import express = require('express');

const router = express.Router();

const Alerta = require('../models/alerta');
const Paciente = require('../models/paciente');
const {
  verifyTokenByRole,
  canAccessPacienteId,
  getMedicoForUser
} = require('../middleware/auth');

require('../models/user');

const requireMedico = verifyTokenByRole(['medico']);

const tipoLabel = (tipo: string) => {
  const labels: Record<string, string> = {
    excesso_acucar: 'Excesso de açúcar',
    excesso_hidratos: 'Excesso de hidratos de carbono',
    limite_diario_calorias: 'Limite diário de calorias ultrapassado',
    limite_diario_hidratos: 'Limite diário de hidratos ultrapassado',
    limite_diario_proteina: 'Limite diário de proteína ultrapassado',
    limite_diario_gordura: 'Limite diário de gordura ultrapassado',
    refeicao_inadequada: 'Refeição inadequada',
    dose_insulina_nao_registada: 'Falta de registo de insulina',
    atividade_insuficiente: 'Atividade física insuficiente'
  };

  return labels[tipo] || tipo;
};

const gravidadeLabel = (gravidade: string) => {
  if (gravidade === 'alta') return 'Alta';
  if (gravidade === 'media') return 'Média';
  return 'Baixa';
};

const mapAlerta = (alerta: any) => {
  const paciente = alerta.pacienteId || {};
  const user = paciente.userId || {};

  return {
    id: String(alerta._id),
    pacienteId: String(paciente._id || alerta.pacienteId),
    pacienteNome: user.name || 'Nome não disponível',
    tipoAlerta: tipoLabel(alerta.tipoAlerta),
    descricao: alerta.mensagem,
    gravidade: gravidadeLabel(alerta.gravidade),
    data: alerta.dataHora,
    estado: alerta.visualizado ? 'Visto' : 'Pendente'
  };
};

const populatePaciente = {
  path: 'pacienteId',
  populate: { path: 'userId', select: 'name email' }
};

router.get('/', requireMedico, async (req, res) => {
  try {
    const medico = await getMedicoForUser((req as any).user.id);

    if (!medico) {
      return res.status(404).json({ error: 'Medico nao associado ao utilizador' });
    }

    const pacientes = await Paciente.find({ medicoId: medico._id }).select('_id');
    const pacienteIds = pacientes.map((paciente: any) => paciente._id);
    const filter: any = { pacienteId: { $in: pacienteIds } };

    if (req.query.pacienteId) {
      const pacienteId = String(req.query.pacienteId);
      const canAccess = await canAccessPacienteId((req as any).user, pacienteId);

      if (!canAccess) {
        return res.status(403).json({ error: 'Sem permissao para consultar alertas deste paciente' });
      }

      filter.pacienteId = pacienteId;
    }

    const tipoMap: Record<string, string> = {
      'Excesso de açúcar': 'excesso_acucar',
      'Excesso de hidratos de carbono': 'excesso_hidratos',
      'Limite diário de calorias ultrapassado': 'limite_diario_calorias',
      'Limite diário de hidratos ultrapassado': 'limite_diario_hidratos',
      'Limite diário de proteína ultrapassado': 'limite_diario_proteina',
      'Limite diário de gordura ultrapassado': 'limite_diario_gordura',
      'Refeição inadequada': 'refeicao_inadequada',
      'Falta de registo de insulina': 'dose_insulina_nao_registada',
      'Atividade física insuficiente': 'atividade_insuficiente'
    };
    const gravidadeMap: Record<string, string> = { Baixa: 'baixa', Média: 'media', Alta: 'alta', Crítica: 'alta' };

    if (req.query.tipoAlerta && tipoMap[String(req.query.tipoAlerta)]) {
      filter.tipoAlerta = tipoMap[String(req.query.tipoAlerta)];
    }

    if (req.query.gravidade && gravidadeMap[String(req.query.gravidade)]) {
      filter.gravidade = gravidadeMap[String(req.query.gravidade)];
    }

    if (req.query.estado === 'Pendente') filter.visualizado = false;
    if (req.query.estado === 'Visto') filter.visualizado = true;

    const alertas = await Alerta.find(filter)
      .populate(populatePaciente)
      .sort({ dataHora: -1 });

    return res.json(alertas.map(mapAlerta));
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

router.patch('/:alertaId/visto', requireMedico, async (req, res) => {
  try {
    const alerta = await Alerta.findById(req.params.alertaId);

    if (!alerta) {
      return res.status(404).json({ error: 'Alerta nao encontrado' });
    }

    const canAccess = await canAccessPacienteId((req as any).user, String(alerta.pacienteId));

    if (!canAccess) {
      return res.status(403).json({ error: 'Sem permissao para atualizar este alerta' });
    }

    alerta.visualizado = true;
    await alerta.save();

    const alertaAtualizado = await Alerta.findById(alerta._id).populate(populatePaciente);
    return res.json(mapAlerta(alertaAtualizado));
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

module.exports = router;

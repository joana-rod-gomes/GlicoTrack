import express = require('express');

const jwt = require('jsonwebtoken');
const { getJwtSecret } = require('../config/env');

const Paciente = require('../models/paciente');
const Medico = require('../models/medico');

const getTokenFromHeader = (req: express.Request) => {
  const authorization = req.headers.authorization;

  if (!authorization || !authorization.startsWith('Bearer ')) {
    return null;
  }

  return authorization.substring('Bearer '.length).trim();
};

const verifyToken = (
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) => {
  const token = getTokenFromHeader(req);

  if (!token) {
    return res.status(401).json({ error: 'Token em falta' });
  }

  try {
    (req as any).user = jwt.verify(token, getJwtSecret());
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Token invalido ou expirado' });
  }
};

const verifyTokenByRole = (roles: string[]) => {
  return (
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    verifyToken(req, res, () => {
      const user = (req as any).user;

      if (!roles.includes(user.role)) {
        return res.status(403).json({ error: 'Permissao negada' });
      }

      next();
    });
  };
};

const getPacienteForUser = async (userId: string) => {
  return Paciente.findOne({ userId });
};

const getMedicoForUser = async (userId: string) => {
  return Medico.findOne({ userId });
};

const buildPacienteAccessFilter = async (user: any) => {
  if (user.role === 'admin') {
    return {};
  }

  if (user.role === 'paciente') {
    const paciente = await getPacienteForUser(user.id);
    return paciente ? { _id: paciente._id } : null;
  }

  if (user.role === 'medico') {
    const medico = await getMedicoForUser(user.id);
    return medico ? { medicoId: medico._id } : null;
  }

  return null;
};

const buildPacienteDocumentFilter = async (user: any, fieldName = 'pacienteId') => {
  if (user.role === 'admin') {
    return {};
  }

  if (user.role === 'paciente') {
    const paciente = await getPacienteForUser(user.id);
    return paciente ? { [fieldName]: paciente._id } : null;
  }

  if (user.role === 'medico') {
    const medico = await getMedicoForUser(user.id);

    if (!medico) {
      return null;
    }

    const pacientes = await Paciente.find({ medicoId: medico._id }).select('_id');
    return { [fieldName]: { $in: pacientes.map((paciente: any) => paciente._id) } };
  }

  return null;
};

const canAccessPacienteId = async (user: any, pacienteId: string) => {
  if (user.role === 'admin') {
    return true;
  }

  if (user.role === 'paciente') {
    const paciente = await Paciente.findOne({ _id: pacienteId, userId: user.id });
    return Boolean(paciente);
  }

  if (user.role === 'medico') {
    const medico = await getMedicoForUser(user.id);

    if (!medico) {
      return false;
    }

    const paciente = await Paciente.findOne({ _id: pacienteId, medicoId: medico._id });
    return Boolean(paciente);
  }

  return false;
};

const getOwnPacienteId = async (user: any) => {
  if (user.role !== 'paciente') {
    return null;
  }

  const paciente = await getPacienteForUser(user.id);
  return paciente?._id;
};

module.exports = {
  verifyToken,
  verifyTokenByRole,
  buildPacienteAccessFilter,
  buildPacienteDocumentFilter,
  canAccessPacienteId,
  getMedicoForUser,
  getOwnPacienteId
};

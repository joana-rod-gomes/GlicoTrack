const SecurityLog = require('../models/securityLog');

const registarLog = async (
  tipo: string,
  user: any,
  descricao: string
) => {
  try {
    await SecurityLog.create({
      tipo,
      utilizadorId: user?._id || user?.id,
      nome: user?.name || user?.nome || user?.email,
      email: user?.email,
      role: user?.role,
      descricao,
      dataHora: new Date()
    });
  } catch (error) {
    console.error('Erro ao registar log:', error);
  }
};

module.exports = {
  registarLog
};
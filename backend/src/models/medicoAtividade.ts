import mongoose = require('mongoose');

const medicoAtividadeSchema = new mongoose.Schema({
  medicoId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Medico',
    required: true
  },

  pacienteId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Paciente',
    required: true
  },

  atividade: {
    type: String,
    required: true
  },

  descricao: {
    type: String
  },

  dataHora: {
    type: Date,
    default: Date.now
  }

}, { timestamps: true });

const MedicoAtividade = mongoose.model('MedicoAtividade', medicoAtividadeSchema);

module.exports = MedicoAtividade;
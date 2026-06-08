import mongoose = require('mongoose');

const alertaSchema = new mongoose.Schema({

  pacienteId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Paciente',
    required: true
  },

  tipoAlerta: {
    type: String,
    enum: [
      'excesso_acucar',
      'excesso_hidratos',
      'refeicao_inadequada',
      'dose_insulina_nao_registada',
      'atividade_insuficiente'
    ],
    required: true
  },

  mensagem: {
    type: String,
    required: true
  },

  gravidade: {
    type: String,
    enum: ['baixa', 'media', 'alta'],
    required: true
  },

  visualizado: {
    type: Boolean,
    default: false
  },

  dataHora: {
    type: Date,
    default: Date.now
  }

}, { timestamps: true });

const Alerta = mongoose.model('Alerta', alertaSchema);

module.exports = Alerta;
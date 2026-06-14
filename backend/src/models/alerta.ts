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
      'limite_diario_calorias',
      'limite_diario_hidratos',
      'limite_diario_acucar',
      'limite_diario_proteina',
      'limite_diario_gordura',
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

  valorConsumido: { type: Number },

  limiteDefinido: { type: Number },

  dataReferencia: { type: String },

  dataHora: {
    type: Date,
    default: Date.now
  }

}, { timestamps: true });

alertaSchema.index(
  { pacienteId: 1, tipoAlerta: 1, dataReferencia: 1 },
  { unique: true, partialFilterExpression: { dataReferencia: { $exists: true } } }
);

const Alerta = mongoose.model('Alerta', alertaSchema);

module.exports = Alerta;

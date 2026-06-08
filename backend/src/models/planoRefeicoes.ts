import mongoose = require('mongoose');

const planoRefeicoesSchema = new mongoose.Schema({
  pacienteId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Paciente',
    required: true
  },

  criadoPor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  nomePlano: {
    type: String,
    required: true
  },

  dataInicio: {
    type: Date,
    required: true
  },

  dataFim: {
    type: Date,
    required: true
  },

  refeicoesPlaneadas: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Refeicao'
    }
  ],

  estado: {
    type: String,
    enum: ['rascunho', 'ativo', 'avaliado', 'arquivado'],
    default: 'rascunho'
  },

  avaliacaoGlobal: {
    type: String,
    enum: ['adequado', 'moderado', 'nao_adequado']
  },

  observacoes: {
    type: String
  }

}, { timestamps: true });

const PlanoRefeicoes = mongoose.model('PlanoRefeicoes', planoRefeicoesSchema);

module.exports = PlanoRefeicoes;
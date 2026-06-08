import mongoose = require('mongoose');

const avaliacaoNutricionalSchema = new mongoose.Schema({
  pacienteId: { type: mongoose.Schema.Types.ObjectId, ref: 'Paciente', required: true },
  refeicaoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Refeicao' },
  classificacao: { type: String, enum: ['verde', 'amarelo', 'vermelho'], required: true },
  motivo: { type: String, required: true },
  sugestao: { type: String },
  dataHora: { type: Date, default: Date.now }
}, { timestamps: true });

const AvaliacaoNutricional = mongoose.model('AvaliacaoNutricional', avaliacaoNutricionalSchema);

module.exports = AvaliacaoNutricional;
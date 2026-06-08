import mongoose = require('mongoose');

const atividadeFisicaSchema = new mongoose.Schema({
  pacienteId: { type: mongoose.Schema.Types.ObjectId, ref: 'Paciente', required: true },
  tipoAtividade: { type: String, required: true },
  duracaoMinutos: { type: Number, required: true },
  intensidade: { type: String, enum: ['baixa', 'moderada', 'alta'], required: true },
  caloriasEstimadas: { type: Number },
  dataHora: { type: Date, default: Date.now },
  observacoes: { type: String }
}, { timestamps: true });

const AtividadeFisica = mongoose.model('AtividadeFisica', atividadeFisicaSchema);

module.exports = AtividadeFisica;
import mongoose = require('mongoose');

const atividadeFisicaSchema = new mongoose.Schema({
  pacienteId: { type: mongoose.Schema.Types.ObjectId, ref: 'Paciente', required: true },
  tipoAtividade: { type: String, required: true },
  duracaoMinutos: { type: Number, required: true, min: 1 },
  intensidade: { type: String, enum: ['baixa', 'moderada', 'alta'], required: true },
  caloriasEstimadas: { type: Number, min: 0 },
  dataHora: { type: Date, required: true },
  observacoes: { type: String }
}, { timestamps: true });

const AtividadeFisica = mongoose.model('AtividadeFisica', atividadeFisicaSchema);

module.exports = AtividadeFisica;

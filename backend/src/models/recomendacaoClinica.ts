import mongoose = require('mongoose');

const recomendacaoClinicaSchema = new mongoose.Schema({
  pacienteId: { type: mongoose.Schema.Types.ObjectId, ref: 'Paciente', required: true },
  medicoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Medico', required: true },
  objetivo: { type: String, required: true, trim: true },
  limiteCaloriasDiarias: { type: Number, min: 0 },
  limiteHidratosCarbonoDiarios: { type: Number, min: 0 },
  limiteAcucaresDiarios: { type: Number, min: 0 },
  recomendacoesGerais: { type: String, required: true, trim: true },
  observacoesClinicas: { type: String, trim: true },
  ativo: { type: Boolean, default: true }
}, { timestamps: true });

const RecomendacaoClinica = mongoose.model('RecomendacaoClinica', recomendacaoClinicaSchema);

module.exports = RecomendacaoClinica;

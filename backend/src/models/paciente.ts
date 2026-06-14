import mongoose = require('mongoose');

const pacienteSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  dataNascimento: { type: Date },
  medicoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Medico' },
  tipoDiabetes: {
    type: String,
    enum: ['tipo_1', 'tipo_2', 'gestacional', 'outro'],
    select: false
  },
  peso: { type: Number, min:0 },
  altura: { type: Number, min:0 },
  objetivoPrincipal: {
    type: String,
    enum: ['controlo_glicemia', 'perda_peso', 'gestao_atividade_fisica']
  },
  tomaInsulinaRegularmente: { type: Boolean, default: false },
  glicemiaAntesRefeicaoAplicavel: { type: Boolean, default: false }
}, { timestamps: true });

const Paciente = mongoose.model('Paciente', pacienteSchema);

module.exports = Paciente;

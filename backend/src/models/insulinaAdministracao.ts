import mongoose = require('mongoose');

const insulinaAdministracaoSchema = new mongoose.Schema({
  pacienteId: { type: mongoose.Schema.Types.ObjectId, ref: 'Paciente', required: true },
  tipoInsulina: {
    type: String,
    enum: ['rapida', 'curta_duracao', 'intermedia', 'longa_duracao', 'mistura'],
    required: true
  },
  dose: { type: Number, required: true },
  unidade: { type: String, default: 'UI' },
  dataHora: { type: Date, default: Date.now },
  regular: { type: Boolean, default: false },
  associadaARefeicao: { type: Boolean, default: false },
  observacoes: { type: String }
}, { timestamps: true });

const InsulinaAdministracao = mongoose.model('InsulinaAdministracao', insulinaAdministracaoSchema);

module.exports = InsulinaAdministracao;
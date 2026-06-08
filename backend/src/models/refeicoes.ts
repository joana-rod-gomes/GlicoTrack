import mongoose = require('mongoose');

const refeicoesSchema = new mongoose.Schema({
  pacienteId: { type: mongoose.Schema.Types.ObjectId, ref: 'Paciente', required: true },
  tipoRefeicao: {
    type: String,
    enum: ['pequeno_almoco', 'almoco', 'jantar', 'lanche', 'ceia'],
    required: true
  },
  alimentos: [
    {
      alimentoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Alimentos', required: true },
      quantidadeGramas: { type: Number, required: true }
    }
  ],
  dataHora: { type: Date, default: Date.now },
  glicemiaAntesRefeicao: { type: Number },
  totalCalorias: { type: Number },
  totalHidratosCarbono: { type: Number },
  totalAcucares: { type: Number },
  totalFibra: { type: Number },
  observacoes: { type: String }
}, { timestamps: true });

const Refeicao = mongoose.model('Refeicao', refeicoesSchema);

module.exports = Refeicao;

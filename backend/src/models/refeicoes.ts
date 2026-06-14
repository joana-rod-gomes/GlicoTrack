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
      nome: { type: String, required: true },
      quantidadeGramas: { type: Number, required: true, min: 0.1, max: 5000 },
      energiaKcal: { type: Number, default: 0 },
      hidratosCarbono: { type: Number, default: 0 },
      acucares: { type: Number, default: 0 },
      proteina: { type: Number, default: 0 },
      lipidios: { type: Number, default: 0 },
      fibra: { type: Number, default: 0 },
      sal: { type: Number, default: 0 },
      classificacaoDiabetes: {
        type: String,
        enum: ['verde', 'amarelo', 'vermelho'],
        default: 'amarelo'
      }
    }
  ],
  dataHora: { type: Date, default: Date.now },
  glicemiaAntesRefeicao: { type: Number },
  totalCalorias: { type: Number },
  totalHidratosCarbono: { type: Number },
  totalAcucares: { type: Number },
  totalFibra: { type: Number },
  totalProteina: { type: Number },
  totalLipidios: { type: Number },
  totalSal: { type: Number },
  classificacao: {
    type: String,
    enum: ['verde', 'amarelo', 'vermelho'],
    default: 'amarelo'
  },
  observacoes: { type: String }
}, { timestamps: true });

const Refeicao = mongoose.model('Refeicao', refeicoesSchema);

module.exports = Refeicao;

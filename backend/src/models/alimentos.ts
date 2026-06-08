import mongoose = require('mongoose');

const alimentosSchema = new mongoose.Schema({
  nome: { type: String, required: true },
  categoria: { type: String },
  indiceGlicemico: { type: Number },
  hidratosCarbono: { type: Number },
  acucares: { type: Number },
  fibra: { type: Number },
  proteina: { type: Number },
  gordura: { type: Number },
  calorias: { type: Number },
  porcaoGramas: { type: Number },
  classificacaoDiabetes: {
    type: String,
    enum: ['verde', 'amarelo', 'vermelho'],
    required: true
  }
}, { timestamps: true });

const Alimentos = mongoose.model('Alimentos', alimentosSchema);

module.exports = Alimentos;
import mongoose = require('mongoose');

const alimentosSchema = new mongoose.Schema({
  codigoInsa: { type: String, unique: true, sparse: true, trim: true },
  nome: { type: String, required: true },
  categoria: { type: String },
  subcategoria: { type: String },
  grupoDetalhado: { type: String },
  porcaoBaseGramas: { type: Number, default: 100 },
  unidadeBase: { type: String, enum: ['g', 'ml'], default: 'g' },
  energiaKcal: { type: Number, default: null },
  energiaKj: { type: Number, default: null },
  lipidios: { type: Number, default: null },
  gorduraSaturada: { type: Number, default: null },
  amido: { type: Number, default: null },
  sal: { type: Number, default: null },
  sodio: { type: Number, default: null },
  potassio: { type: Number, default: null },
  calcio: { type: Number, default: null },
  fosforo: { type: Number, default: null },
  magnesio: { type: Number, default: null },
  ferro: { type: Number, default: null },
  zinco: { type: Number, default: null },
  agua: { type: Number, default: null },
  fonte: { type: String, enum: ['INSA_TCA', 'MANUAL'], default: 'MANUAL' },
  ativo: { type: Boolean, default: true },
  indiceGlicemico: { type: Number },
  hidratosCarbono: { type: Number, default: null },
  acucares: { type: Number, default: null },
  fibra: { type: Number, default: null },
  proteina: { type: Number, default: null },
  gordura: { type: Number, default: null },
  calorias: { type: Number, default: null },
  porcaoGramas: { type: Number, default: 100 },
  classificacaoDiabetes: {
    type: String,
    enum: ['verde', 'amarelo', 'vermelho'],
    required: true,
    default: 'amarelo'
  }
}, { timestamps: true });

alimentosSchema.index({ nome: 1 });
alimentosSchema.index({ categoria: 1, classificacaoDiabetes: 1, ativo: 1 });

const Alimentos = mongoose.model('Alimentos', alimentosSchema);

module.exports = Alimentos;

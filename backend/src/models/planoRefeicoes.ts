import mongoose = require('mongoose');
const { calcularEstadoPlano } = require('../services/planoRefeicoesEstado');

const itemPlanoSchema = new mongoose.Schema({
  categoria: { type: String, required: true, trim: true },
  descricao: { type: String, default: '', trim: true },
  quantidade: { type: String, required: true, trim: true },
  proteina: { type: Number, min: 0, default: 0 },
  hidratos: { type: Number, min: 0, default: 0 },
  gordura: { type: Number, min: 0, default: 0 },
  calorias: { type: Number, min: 0, default: 0 }
}, { _id: false });

const refeicaoPlanoSchema = new mongoose.Schema({
  tipo: { type: String, required: true, trim: true },
  nome: { type: String, required: true, trim: true },
  itens: {
    type: [itemPlanoSchema],
    validate: {
      validator: (itens: unknown[]) => Array.isArray(itens) && itens.length > 0,
      message: 'Cada refeição deve ter pelo menos um item.'
    }
  }
}, { _id: false });

const totaisSchema = new mongoose.Schema({
  proteina: { type: Number, min: 0, default: 0 },
  hidratos: { type: Number, min: 0, default: 0 },
  gordura: { type: Number, min: 0, default: 0 },
  calorias: { type: Number, min: 0, default: 0 }
}, { _id: false });

const planoRefeicoesSchema = new mongoose.Schema({
  pacienteId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Paciente',
    required: true
  },

  criadoPor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  nomePlano: {
    type: String,
    required: true
  },

  dataInicio: {
    type: Date,
    required: true
  },

  dataFim: {
    type: Date,
    required: true
  },

  refeicoesPlaneadas: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Refeicao'
    }
  ],

  refeicoes: {
    type: [refeicaoPlanoSchema],
    default: []
  },

  totais: {
    type: totaisSchema,
    default: () => ({ proteina: 0, hidratos: 0, gordura: 0, calorias: 0 })
  },

  estado: {
    type: String,
    enum: ['por_iniciar', 'ativo', 'finalizado', 'suspenso'],
    required: true
  },

  suspenso: {
    type: Boolean,
    default: false
  },

  observacoes: {
    type: String
  }

}, { timestamps: true });

planoRefeicoesSchema.pre('validate', function(this: any) {
  const totais = (this.refeicoes || []).reduce(
    (soma: any, refeicao: any) => (refeicao.itens || []).reduce((subtotal: any, item: any) => ({
      proteina: subtotal.proteina + (Number(item.proteina) || 0),
      hidratos: subtotal.hidratos + (Number(item.hidratos) || 0),
      gordura: subtotal.gordura + (Number(item.gordura) || 0),
      calorias: subtotal.calorias + (Number(item.calorias) || 0)
    }), soma),
    { proteina: 0, hidratos: 0, gordura: 0, calorias: 0 }
  );
  this.totais = totais;
  this.estado = calcularEstadoPlano(this.dataInicio, this.dataFim, Boolean(this.suspenso));
});

const PlanoRefeicoes = mongoose.model('PlanoRefeicoes', planoRefeicoesSchema);

module.exports = PlanoRefeicoes;

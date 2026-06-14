import mongoose = require('mongoose');
const { calcularEstadoPlano } = require('../services/planoRefeicoesEstado');

const totaisVazios = () => ({ proteina: 0, hidratos: 0, acucares: 0, fibra: 0, gordura: 0, calorias: 0 });
const arredondar = (valor: number) => Math.round(valor * 100) / 100;

const totaisSchema = new mongoose.Schema({
  proteina: { type: Number, min: 0, default: 0 },
  hidratos: { type: Number, min: 0, default: 0 },
  acucares: { type: Number, min: 0, default: 0 },
  fibra: { type: Number, min: 0, default: 0 },
  gordura: { type: Number, min: 0, default: 0 },
  calorias: { type: Number, min: 0, default: 0 }
}, { _id: false });

const itemPlanoSchema = new mongoose.Schema({
  alimentoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Alimentos' },
  nomeAlimento: { type: String, trim: true },
  quantidadeGramas: { type: Number, min: 0.1, max: 5000 },
  categoria: { type: String, required: true, trim: true },
  descricao: { type: String, default: '', trim: true },
  quantidade: { type: String, required: true, trim: true },
  proteina: { type: Number, min: 0, default: 0 },
  hidratos: { type: Number, min: 0, default: 0 },
  acucares: { type: Number, min: 0, default: 0 },
  fibra: { type: Number, min: 0, default: 0 },
  gordura: { type: Number, min: 0, default: 0 },
  calorias: { type: Number, min: 0, default: 0 },
  classificacaoDiabetes: {
    type: String,
    enum: ['verde', 'amarelo', 'vermelho'],
    default: 'amarelo'
  }
}, { _id: false });

const refeicaoPlanoSchema = new mongoose.Schema({
  tipo: { type: String, required: true, trim: true },
  nome: { type: String, required: true, trim: true },
  horaSugerida: { type: String, default: '', trim: true },
  observacoes: { type: String, default: '', trim: true },
  itens: {
    type: [itemPlanoSchema],
    validate: {
      validator: (itens: unknown[]) => Array.isArray(itens) && itens.length > 0,
      message: 'Cada refeição deve ter pelo menos um alimento.'
    }
  },
  totais: { type: totaisSchema, default: totaisVazios },
  avaliacao: {
    type: String,
    enum: ['adequado', 'moderado', 'nao_adequado'],
    default: 'moderado'
  }
}, { _id: false });

const diaPlanoSchema = new mongoose.Schema({
  diaSemana: {
    type: String,
    enum: ['segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado', 'domingo'],
    required: true
  },
  data: { type: Date },
  refeicoes: {
    type: [refeicaoPlanoSchema],
    validate: {
      validator: (refeicoes: unknown[]) => Array.isArray(refeicoes) && refeicoes.length > 0,
      message: 'Cada dia deve ter pelo menos uma refeição.'
    }
  },
  totaisDia: { type: totaisSchema, default: totaisVazios }
}, { _id: false });

const planoRefeicoesSchema = new mongoose.Schema({
  pacienteId: { type: mongoose.Schema.Types.ObjectId, ref: 'Paciente', required: true },
  criadoPor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  nomePlano: { type: String, required: true },
  dataInicio: { type: Date, required: true },
  dataFim: { type: Date, required: true },
  refeicoesPlaneadas: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Refeicao' }],
  // Mantido para leitura de planos anteriores à estrutura semanal.
  refeicoes: { type: [refeicaoPlanoSchema], default: [] },
  dias: { type: [diaPlanoSchema], default: [] },
  totais: { type: totaisSchema, default: totaisVazios },
  estado: {
    type: String,
    enum: ['por_iniciar', 'ativo', 'finalizado', 'suspenso'],
    required: true
  },
  suspenso: { type: Boolean, default: false },
  observacoes: { type: String }
}, { timestamps: true });

const somarRefeicoes = (refeicoes: any[]) => refeicoes.reduce((total: any, refeicao: any) => {
  for (const campo of Object.keys(total)) total[campo] += Number(refeicao.totais?.[campo] || 0);
  return total;
}, totaisVazios());

planoRefeicoesSchema.pre('validate', function(this: any) {
  if ((this.dias || []).length) {
    for (const dia of this.dias) {
      dia.totaisDia = Object.fromEntries(Object.entries(somarRefeicoes(dia.refeicoes || []))
        .map(([campo, valor]) => [campo, arredondar(Number(valor))]));
    }
    this.totais = Object.fromEntries(Object.entries((this.dias || []).reduce((total: any, dia: any) => {
      for (const campo of Object.keys(total)) total[campo] += Number(dia.totaisDia?.[campo] || 0);
      return total;
    }, totaisVazios())).map(([campo, valor]) => [campo, arredondar(Number(valor))]));
  }
  this.estado = calcularEstadoPlano(this.dataInicio, this.dataFim, Boolean(this.suspenso));
});

const PlanoRefeicoes = mongoose.model('PlanoRefeicoes', planoRefeicoesSchema);
module.exports = PlanoRefeicoes;

import mongoose = require('mongoose');

const SecurityLogSchema = new mongoose.Schema({
  tipo: {
    type: String,
    required: true
  },

  utilizadorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },

  nome: {
    type: String
  },

  email: {
    type: String
  },

  role: {
    type: String
  },

  descricao: {
    type: String,
    required: true
  },

  dataHora: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('SecurityLog', SecurityLogSchema);
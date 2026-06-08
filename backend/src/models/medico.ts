import mongoose = require('mongoose');

const medicoSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  numeroCedulaProfissional: { type: String, required: true }
}, { timestamps: true });

const Medico = mongoose.model('Medico', medicoSchema);

module.exports = Medico;
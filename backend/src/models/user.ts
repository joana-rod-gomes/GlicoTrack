import mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, required: true, enum: ['paciente', 'medico', 'admin'] },
    ativo:{ type: Boolean, default: true}
},
{timestamps: true });

const User = mongoose.model('User', userSchema);

module.exports = User;




import mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    role: { type: String, required: true, enum: ['paciente', 'medico', 'admin'] },
    ativo:{ type: Boolean, default: true}
},
{timestamps: true });

const User = mongoose.model('User', userSchema);

module.exports = User;




import express = require('express');
import crypto = require('crypto');

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const User = require('../models/user');
const Paciente = require('../models/paciente');
const Medico = require('../models/medico');
const PasswordResetToken = require('../models/passwordResetToken');
const { getJwtSecret } = require('../config/env');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();
const allowedRoles = ['paciente', 'medico', 'admin'];

const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const sanitizeUser = (user: any) => {
  const safeUser = user.toObject ? user.toObject() : { ...user };
  delete safeUser.password;
  return safeUser;
};

const createToken = (user: any) => {
  return jwt.sign(
    {
      id: user._id,
      role: user.role,
      email: user.email
    },
    getJwtSecret(),
    { expiresIn: '12h' }
  );
};

router.post('/register', async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      role,
      ativo,
      numeroCedulaProfissional,
      especialidade
    } = req.body;

    if (!name || typeof name !== 'string') {
      return res.status(400).json({ error: 'Nome obrigatorio' });
    }

    if (!email || typeof email !== 'string' || !isValidEmail(email)) {
      return res.status(400).json({ error: 'Email invalido' });
    }

    if (!password || typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ error: 'Password obrigatoria com pelo menos 6 caracteres' });
    }

    if (!role || !allowedRoles.includes(role)) {
      return res.status(400).json({ error: 'Role invalido' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      return res.status(409).json({ error: 'Email ja registado' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = new User({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role,
      ativo
    });

    await user.save();

    if (role === 'paciente') {
      const paciente = new Paciente({
        userId: user._id
      });

      await paciente.save();
    }

    if (role === 'medico') {
      if (!numeroCedulaProfissional) {
        await User.findByIdAndDelete(user._id);
        return res.status(400).json({ error: 'Numero de cedula profissional obrigatorio para medico' });
      }

      const medico = new Medico({
        userId: user._id,
        numeroCedulaProfissional,
        especialidade
      });

      await medico.save();
    }

    res.status(201).json({
      message: 'Utilizador registado com sucesso',
      data: sanitizeUser(user)
    });
  } catch (error) {
    res.status(400).json({
      error: (error as Error).message
    });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || typeof email !== 'string' || !isValidEmail(email)) {
      return res.status(400).json({ error: 'Email invalido' });
    }

    if (!password || typeof password !== 'string') {
      return res.status(400).json({ error: 'Password obrigatoria' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });

    if (!user) {
      return res.status(401).json({ error: 'Credenciais invalidas' });
    }

    const passwordMatches = await bcrypt.compare(password, user.password);

    if (!passwordMatches) {
      return res.status(401).json({ error: 'Credenciais invalidas' });
    }

    const token = createToken(user);

    res.json({
      message: 'Login efetuado com sucesso',
      token,
      user: sanitizeUser(user)
    });
  } catch (error) {
    res.status(500).json({
      error: (error as Error).message
    });
  }
});

router.get('/me', verifyToken, async (req, res) => {
  try {
    const user = await User.findById((req as any).user.id);

    if (!user) {
      return res.status(404).json({ error: 'Utilizador nao encontrado' });
    }

    res.json({
      user: sanitizeUser(user)
    });
  } catch (error) {
    res.status(401).json({
      error: 'Token invalido ou expirado'
    });
  }
});

router.post('/reset-password', async (req, res) => {
  try {
    const token = String(req.body?.token || '');
    const novaPassword = String(req.body?.novaPassword || '');
    const confirmarPassword = String(req.body?.confirmarPassword || '');

    if (!token) return res.status(400).json({ error: 'Token obrigatório' });
    if (novaPassword.length < 6) return res.status(400).json({ error: 'A nova password deve ter pelo menos 6 caracteres' });
    if (novaPassword !== confirmarPassword) return res.status(400).json({ error: 'As passwords não coincidem' });

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const resetToken = await PasswordResetToken.findOne({
      tokenHash,
      usedAt: { $exists: false },
      expiresAt: { $gt: new Date() }
    });
    if (!resetToken) return res.status(400).json({ error: 'Link inválido ou expirado' });

    const user = await User.findById(resetToken.userId);
    if (!user) return res.status(400).json({ error: 'Link inválido ou expirado' });

    user.password = await bcrypt.hash(novaPassword, 10);
    resetToken.usedAt = new Date();
    await Promise.all([user.save(), resetToken.save()]);
    await PasswordResetToken.deleteMany({ userId: user._id, _id: { $ne: resetToken._id } });
    return res.json({ message: 'Palavra-passe alterada com sucesso.' });
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

module.exports = router;

import express = require('express');
import crypto = require('crypto');

const router = express.Router();
const User = require('../models/user');
const PasswordResetToken = require('../models/passwordResetToken');
const { verifyTokenByRole, getMedicoForUser } = require('../middleware/auth');
const { sendPasswordResetLink } = require('../services/passwordResetMailer');

const requireMedico = verifyTokenByRole(['medico']);
const resetMessage = 'Link enviado para o seu email.';

const mapPerfil = (medico: any, user: any) => ({
  id: String(user._id),
  nome: user.name,
  email: user.email,
  numeroCedulaProfissional: medico.numeroCedulaProfissional,
  role: 'Médico',
  ativo: user.ativo,
  createdAt: user.createdAt
});

const getPerfil = async (userId: string) => {
  const [user, medico] = await Promise.all([
    User.findById(userId),
    getMedicoForUser(userId)
  ]);
  return { user, medico };
};

router.get('/', requireMedico, async (req, res) => {
  try {
    const { user, medico } = await getPerfil((req as any).user.id);
    if (!user || !medico) return res.status(404).json({ error: 'Perfil médico não encontrado' });
    return res.json(mapPerfil(medico, user));
  } catch (error) {
    return res.status(500).json({ error: 'Não foi possível carregar o perfil.' });
  }
});

router.post('/password-reset-link', requireMedico, async (req, res) => {
  try {
    const { user, medico } = await getPerfil((req as any).user.id);
    if (!user || !medico) return res.status(404).json({ error: 'Perfil médico não encontrado' });

    const token = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
    await PasswordResetToken.deleteMany({ userId: user._id, usedAt: { $exists: false } });
    const resetToken = await PasswordResetToken.create({ userId: user._id, tokenHash, expiresAt });

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:4200';
    try {
      await sendPasswordResetLink(user.email, `${frontendUrl}/reset-password?token=${token}`);
    } catch (error) {
      await PasswordResetToken.findByIdAndDelete(resetToken._id);
      throw error;
    }

    return res.json({ message: resetMessage });
  } catch (error) {
    return res.status(500).json({ error: 'Não foi possível enviar o link.' });
  }
});

router.put('/', requireMedico, async (req, res) => {
  return res.status(403).json({ error: 'Os dados profissionais só podem ser alterados pelo administrador.' });
});

router.put('/password', requireMedico, async (_req, res) => {
  return res.status(403).json({ error: 'A alteração da palavra-passe deve ser pedida por link enviado por email.' });
});

module.exports = router;

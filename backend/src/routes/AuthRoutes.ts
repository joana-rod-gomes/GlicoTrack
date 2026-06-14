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
const { sendPasswordResetLink } = require('../services/passwordResetMailer');
const { registarLog } = require('../services/securityLogService');
const { isStrongPassword, passwordPolicyMessage } = require('../utils/passwordPolicy');

const router = express.Router();
const forgotPasswordSuccessMessage = 'Foi enviado um link de recuperação para o email indicado.';

const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const hashResetToken = (token: string) => crypto.createHash('sha256').update(token).digest('hex');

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

    if (!isStrongPassword(password)) {
      return res.status(400).json({ error: passwordPolicyMessage });
    }

    if (role !== 'paciente') {
      return res.status(403).json({ error: 'O registo publico apenas permite criar pacientes' });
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

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');

    if (!user) {
  await registarLog(
    'login_failed',
    { email, role: '-' },
    `Tentativa de login falhada: email não registado (${email})`
  );

  return res.status(401).json({ error: 'Credenciais invalidas' });

    }
    if (user.ativo === false) {
  await registarLog(
    'login_blocked',
    user,
    `Tentativa de login bloqueada: conta desativada (${user.email})`
  );

  return res.status(403).json({
    error: 'Conta desativada. Contacte o administrador.'
  });
}

    const passwordMatches = await bcrypt.compare(password, user.password);

    if (!passwordMatches) {
  await registarLog(
    'login_failed',
    user,
    `Tentativa de login falhada: password incorreta (${user.email})`
  );

  return res.status(401).json({ error: 'Credenciais invalidas' });
}

    const token = createToken(user);

    await registarLog('login', user, 'Utilizador iniciou sessão');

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

router.patch('/change-password', verifyToken, async (req, res) => {
  try {
    const currentPassword = String(req.body?.currentPassword || '');
    const newPassword = String(req.body?.newPassword || '');

    if (!currentPassword) {
      return res.status(400).json({ error: 'Introduza a palavra-passe atual.' });
    }

    if (!isStrongPassword(newPassword)) {
      return res.status(400).json({ error: passwordPolicyMessage });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({ error: 'A nova palavra-passe deve ser diferente da palavra-passe atual.' });
    }

    const user = await User.findById((req as any).user.id).select('+password');

    if (!user) {
      return res.status(404).json({ error: 'Utilizador não encontrado.' });
    }

    const currentPasswordMatches = await bcrypt.compare(currentPassword, user.password);

    if (!currentPasswordMatches) {
      return res.status(400).json({ error: 'A palavra-passe atual está incorreta.' });
    }

    const newPasswordMatchesCurrent = await bcrypt.compare(newPassword, user.password);

    if (newPasswordMatchesCurrent) {
      return res.status(400).json({ error: 'A nova palavra-passe deve ser diferente da palavra-passe atual.' });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
    await PasswordResetToken.deleteMany({ userId: user._id });

    return res.json({ message: 'Palavra-passe alterada com sucesso.' });
  } catch (error) {
    return res.status(500).json({ error: 'Não foi possível alterar a palavra-passe.' });
  }
});

router.post('/forgot-password', async (req, res) => {
  const email = String(req.body?.email || '').toLowerCase().trim();

  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'Introduza um email válido.' });
  }

  try {
    const user = await User.findOne({ email });

    if (!user) return res.json({ message: forgotPasswordSuccessMessage });
    await registarLog('forgot_password', user, 'Utilizador pediu recuperação de palavra-passe');

    const token = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashResetToken(token);

    await PasswordResetToken.deleteMany({ userId: user._id });
    const resetToken = await PasswordResetToken.create({ userId: user._id, tokenHash });

    try {
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:4200';
      await sendPasswordResetLink(
        user.email,
        `${frontendUrl}/reset-password/${token}`
      );
    } catch (error) {
      await PasswordResetToken.findByIdAndDelete(resetToken._id);
      throw error;
    }

    return res.json({ message: forgotPasswordSuccessMessage });
  } catch (error) {
    console.error('[password-reset] Não foi possível processar o pedido.');
    return res.status(500).json({ message: 'Não foi possível processar o pedido. Tente novamente mais tarde.' });
  }
});

const resetPassword = async (req: express.Request, res: express.Response) => {
  try {
    const token = String(req.params.token || req.body?.token || '');
    const novaPassword = String(req.body?.password || req.body?.novaPassword || '');
    const confirmarPassword = req.body?.confirmarPassword === undefined
      ? novaPassword
      : String(req.body.confirmarPassword);

    if (!token) return res.status(400).json({ error: 'Token obrigatório' });
    if (!isStrongPassword(novaPassword)) return res.status(400).json({ error: passwordPolicyMessage });
    if (novaPassword !== confirmarPassword) return res.status(400).json({ error: 'As palavras-passe não coincidem.' });

    const tokenHash = hashResetToken(token);
    const resetToken = await PasswordResetToken.findOneAndDelete({
      tokenHash,
      usedAt: { $exists: false },
      expiresAt: { $gt: new Date() }
    });
    if (!resetToken) return res.status(400).json({ error: 'O link de recuperação é inválido ou já foi utilizado. Solicite um novo email.' });

    const user = await User.findById(resetToken.userId).select('+password');
    if (!user) return res.status(400).json({ error: 'O link de recuperação é inválido ou já foi utilizado. Solicite um novo email.' });

    user.password = await bcrypt.hash(novaPassword, 10);
    await user.save();
    await PasswordResetToken.deleteMany({ userId: user._id });
    await registarLog('reset_password', user, 'Utilizador redefiniu a palavra-passe');
    return res.json({ message: 'Palavra-passe alterada com sucesso.' });
  } catch (error) {
    return res.status(500).json({ error: 'Não foi possível alterar a palavra-passe.' });
  }
};

router.post('/reset-password/:token', resetPassword);
router.post('/reset-password', resetPassword);

router.post('/logout', verifyToken, async (req, res) => {

  try {

    await registarLog(
      'logout',
      (req as any).user,
      `Logout efetuado`
    );

    res.json({
      message: 'Logout efetuado com sucesso'
    });

  } catch (error) {

    res.status(500).json({
      error: 'Erro ao efetuar logout'
    });

  }

});

module.exports = router;

import express = require('express');

const bcrypt = require('bcryptjs');
const router = express.Router();
const User = require('../models/user');
const Medico = require('../models/medico');
const { verifyTokenByRole, getMedicoForUser } = require('../middleware/auth');

const requireMedico = verifyTokenByRole(['medico']);
const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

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
    return res.status(500).json({ error: (error as Error).message });
  }
});

router.put('/password', requireMedico, async (req, res) => {
  try {
    const { passwordAtual, novaPassword, confirmarPassword } = req.body || {};
    if (!passwordAtual || !novaPassword || !confirmarPassword) {
      return res.status(400).json({ error: 'Todos os campos de password são obrigatórios' });
    }
    if (novaPassword.length < 6) return res.status(400).json({ error: 'A nova password deve ter pelo menos 6 caracteres' });
    if (novaPassword !== confirmarPassword) return res.status(400).json({ error: 'A nova password e a confirmação não coincidem' });

    const { user, medico } = await getPerfil((req as any).user.id);
    if (!user || !medico) return res.status(404).json({ error: 'Perfil médico não encontrado' });
    if (!(await bcrypt.compare(passwordAtual, user.password))) {
      return res.status(400).json({ error: 'A password atual está incorreta' });
    }

    user.password = await bcrypt.hash(novaPassword, 10);
    await user.save();
    return res.json({ message: 'Password alterada com sucesso.' });
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

router.put('/', requireMedico, async (req, res) => {
  try {
    const nome = String(req.body?.nome || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const numeroCedulaProfissional = String(req.body?.numeroCedulaProfissional || '').trim();
    if (!nome) return res.status(400).json({ error: 'Nome obrigatório' });
    if (!isValidEmail(email)) return res.status(400).json({ error: 'Email inválido' });
    if (!numeroCedulaProfissional) return res.status(400).json({ error: 'Número da cédula profissional obrigatório' });

    const { user, medico } = await getPerfil((req as any).user.id);
    if (!user || !medico) return res.status(404).json({ error: 'Perfil médico não encontrado' });

    const existingUser = await User.findOne({ email, _id: { $ne: user._id } });
    if (existingUser) return res.status(409).json({ error: 'Email já registado noutro utilizador' });

    user.name = nome;
    user.email = email;
    medico.numeroCedulaProfissional = numeroCedulaProfissional;
    await Promise.all([user.save(), medico.save()]);
    return res.json(mapPerfil(medico, user));
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

module.exports = router;

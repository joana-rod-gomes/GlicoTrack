import express = require('express');
const bcrypt = require('bcryptjs');

const router = express.Router();

const User = require('../models/user');
const Paciente = require('../models/paciente');
const Medico = require('../models/medico');
const { verifyTokenByRole } = require('../middleware/auth');
const { isStrongPassword, passwordPolicyMessage } = require('../utils/passwordPolicy');

router.use(verifyTokenByRole(['admin']));


// REGISTER USER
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

    if (!isStrongPassword(password)) {
      return res.status(400).json({ error: passwordPolicyMessage });
    }

    // criar user
    const user = new User({
      name,
      email,
      password: await bcrypt.hash(password, 10),
      role,
      ativo
    });

    await user.save();

    // se for paciente
    if (role === 'paciente') {

      const paciente = new Paciente({
        userId: user._id
      });

      await paciente.save();
    }

    // se for medico
    if (role === 'medico') {

      const medico = new Medico({
        userId: user._id,
        numeroCedulaProfissional,
        especialidade
      });

      await medico.save();
    }

    // remover password da resposta
    const safeUser = user.toObject();
    delete safeUser.password;

    res.status(201).json({
      message: 'Utilizador criado com sucesso',
      data: safeUser
    });

  } catch (error) {

    res.status(400).json({
      error: (error as Error).message
    });

  }

});


// GET ALL USERS
router.get('/', async (req, res) => {

  try {

    const users = await User.find();

    res.json(users);

  } catch (error) {

    res.status(500).json({
      error: (error as Error).message
    });

  }

});


// GET USER BY ID
router.get('/:id', async (req, res) => {

  try {

    const user = await User.findById(req.params.id);

    if (!user) {

      return res.status(404).json({
        error: 'Utilizador não encontrado'
      });

    }

    res.json(user);

  } catch (error) {

    res.status(500).json({
      error: (error as Error).message
    });

  }

});


// UPDATE USER
router.put('/:id', async (req, res) => {

  try {
    const updates = { ...req.body };

    if (updates.password !== undefined) {
      if (!isStrongPassword(updates.password)) {
        return res.status(400).json({ error: passwordPolicyMessage });
      }
      updates.password = await bcrypt.hash(updates.password, 10);
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true }
    );

    if (!user) {

      return res.status(404).json({
        error: 'Utilizador não encontrado'
      });

    }

    res.json({
      message: 'Utilizador atualizado',
      data: user
    });

  } catch (error) {

    res.status(400).json({
      error: (error as Error).message
    });

  }

});


// DELETE USER
router.delete('/:id', async (req, res) => {

  try {

    const user = await User.findByIdAndDelete(req.params.id);

    if (!user) {

      return res.status(404).json({
        error: 'Utilizador não encontrado'
      });

    }

    res.json({
      message: 'Utilizador apagado'
    });

  } catch (error) {

    res.status(500).json({
      error: (error as Error).message
    });

  }

});

router.get('/', async (req, res) => {

  try {

    const users = await User.find();

    res.json(users);

  } catch (error) {

    res.status(500).json({
      error: (error as Error).message
    });

  }

});



module.exports = router;

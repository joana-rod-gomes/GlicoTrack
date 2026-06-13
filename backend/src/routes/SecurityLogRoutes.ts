import express = require('express');
console.log('SECURITY LOG ROUTES CARREGADO');
const router = express.Router();

const SecurityLog = require('../models/securityLog');
const { verifyTokenByRole } = require('../middleware/auth');

router.get('/', verifyTokenByRole(['admin']), async (req, res) => {
  try {
    const logs = await SecurityLog.find()
      .sort({ dataHora: -1 });

    res.json(logs);

  } catch (error) {
    res.status(500).json({
      error: (error as Error).message
    });
  }
});

module.exports = router;
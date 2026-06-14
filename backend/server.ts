import dns = require('dns');
import express = require('express');
import mongoose = require('mongoose');
import bodyParser = require('body-parser');
import cors = require('cors');
import path = require('path');
import dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '.env') });

// Força o Node a usar DNS públicos, necessário em algumas redes/hotspots
dns.setServers(['8.8.8.8', '1.1.1.1']);

const app = express();
const PORT = Number(process.env.PORT) || 8080;
const mongoUri = process.env.MONGO_URI;
const allowedOrigins = new Set([
  process.env.FRONTEND_URL || 'http://localhost:4300',
  'http://localhost:4200',
  'http://localhost:4300'
]);

if (!mongoUri) {
  throw new Error('MONGO_URI não está definido no ficheiro .env');
}

// Middleware
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.has(origin)) {
      callback(null, true);
      return;
    }

    callback(new Error('Origem nao permitida'));
  }
}));

// Conexão MongoDB 
// Routes
const authRoutes = require('./src/routes/AuthRoutes');
app.use('/api/auth', authRoutes);

const userRoutes = require('./src/routes/UserRoutes');
app.use('/api/users', userRoutes);

const securityLogRoutes = require('./src/routes/SecurityLogRoutes');
app.use('/api/security-logs', securityLogRoutes);

const exportRoutes = require('./src/routes/ExportRoutes');
app.use('/api/export', exportRoutes);

const pacienteRoutes = require('./src/routes/PacienteRoutes');
app.use('/api/pacientes', pacienteRoutes);

const alimentoRoutes = require('./src/routes/AlimentoRoutes');
app.use('/api/alimentos', alimentoRoutes);

const medicoAtividadeRoutes = require('./src/routes/MedicoAtividadeRoutes');
app.use('/api/medicoAtividades', medicoAtividadeRoutes);

const medicoRoutes = require('./src/routes/MedicoRoutes');
app.use('/api/medicos', medicoRoutes);

const medicoPacienteRoutes = require('./src/routes/MedicoPacienteRoutes');
app.use('/api/medico/pacientes', medicoPacienteRoutes);

const medicoAlertaRoutes = require('./src/routes/MedicoAlertaRoutes');
app.use('/api/medico/alertas', medicoAlertaRoutes);

const medicoPlanoRefeicoesRoutes = require('./src/routes/MedicoPlanoRefeicoesRoutes');
app.use('/api/medico/planos-refeicoes', medicoPlanoRefeicoesRoutes);

const medicoExportacaoXmlRoutes = require('./src/routes/MedicoExportacaoXmlRoutes');
app.use('/api/medico/exportacao-xml', medicoExportacaoXmlRoutes);

const medicoPerfilRoutes = require('./src/routes/MedicoPerfilRoutes');
app.use('/api/medico/perfil', medicoPerfilRoutes);

const refeicaoRoutes = require('./src/routes/RefeicaoRoutes');
app.use('/api/refeicoes', refeicaoRoutes);

const atividadeFisicaRoutes = require('./src/routes/AtividadeFisicaRoutes');
app.use('/api/atividades', atividadeFisicaRoutes);

const insulinaAdministracaoRoutes = require('./src/routes/InsulinaAdministracaoRoutes');
app.use('/api/insulina', insulinaAdministracaoRoutes);

const alertaRoutes = require('./src/routes/AlertaRoutes');
app.use('/api/alertas', alertaRoutes);

const avaliacaoNutricionalRoutes = require('./src/routes/AvaliacaoNutricionalRoutes');
app.use('/api/avaliacoes', avaliacaoNutricionalRoutes);

const planoRefeicoesRoutes = require('./src/routes/PlanoRefeicoesRoutes');
app.use('/api/planos-refeicoes', planoRefeicoesRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: 'Rota nao encontrada' });
});

app.use((
  _error: unknown,
  _req: express.Request,
  res: express.Response,
  _next: express.NextFunction
) => {
  res.status(500).json({ error: 'Erro interno do servidor' });
});

// Start server only after every route has been registered.
mongoose.connect(mongoUri)
  .then(() => {
    console.log('MongoDB connected');
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch(() => {
    console.error('MongoDB connection error. Verifique MONGO_URI e a ligação de rede.');
    process.exitCode = 1;
  });

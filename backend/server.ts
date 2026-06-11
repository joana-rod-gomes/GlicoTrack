const dns = require("dns");
import express = require('express');
import mongoose = require('mongoose');
import bodyParser = require('body-parser');
import cors = require('cors');

const { loadEnv } = require('./src/config/env');

loadEnv();

// Força o Node a usar DNS públicos, necessário em algumas redes/hotspots
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const app = express();
const PORT = 8080;

// Middleware
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(cors());

// Conexão MongoDB 
mongoose.connect("mongodb+srv://raquelrosas:mongo@cluster0.rk864tk.mongodb.net/infmed?retryWrites=true&w=majority&appName=Cluster0&family=4")
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.log(err));

// Routes
const authRoutes = require('./src/routes/AuthRoutes');
app.use('/api/auth', authRoutes);

const userRoutes = require('./src/routes/UserRoutes');
app.use('/api/users', userRoutes);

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

const recomendacaoClinicaRoutes = require('./src/routes/RecomendacaoClinicaRoutes');
app.use('/api/medico/recomendacoes', recomendacaoClinicaRoutes);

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

// Start server only after every route has been registered.
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

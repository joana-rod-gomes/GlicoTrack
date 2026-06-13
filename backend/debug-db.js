const mongoose = require('mongoose');
const dns = require('dns');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '.env') });
dns.setServers(['8.8.8.8', '1.1.1.1']);

const uri = process.env.MONGO_URI;

if (!uri) {
  throw new Error('MONGO_URI não está definido no ficheiro .env');
}

(async () => {
  try {
    const conn = await mongoose.connect(uri, { dbName: 'infmed' });
    console.log('connected');

    const pacientes = await conn.connection.db.collection('pacientes').find().limit(5).toArray();
    console.log('pacientes count', pacientes.length);
    pacientes.forEach((p) => {
      console.log('PACIENTE', {
        pacienteId: String(p._id),
        userId: String(p.userId),
        medicoId: String(p.medicoId),
        nome: p.nome || p.userId?.name || null,
        email: p.email || null
      });
    });

    const medicos = await conn.connection.db.collection('medicos').find().limit(5).toArray();
    console.log('medicos count', medicos.length);
    medicos.forEach((m) => {
      console.log('MEDICO', {
        medicoId: String(m._id),
        userId: String(m.userId),
      });
    });

    await mongoose.disconnect();
  } catch (_err) {
    console.error('MongoDB connection error. Verifique MONGO_URI e a ligação de rede.');
    process.exit(1);
  }
})();

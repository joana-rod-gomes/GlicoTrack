const mongoose = require('mongoose');

const uri = "mongodb+srv://raquelrosas:mongo@cluster0.rk864tk.mongodb.net/infmed?retryWrites=true&w=majority&appName=Cluster0&family=4";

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
  } catch (err) {
    console.error('ERROR', err);
    process.exit(1);
  }
})();

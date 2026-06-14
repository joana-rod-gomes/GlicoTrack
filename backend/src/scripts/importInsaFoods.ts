import mongoose = require('mongoose');
import path = require('path');
import dotenv = require('dotenv');
import dns = require('dns');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dns.setServers(['8.8.8.8', '1.1.1.1']);
const { importarAlimentosInsa } = require('../services/insaFoodImport.service');

const executar = async () => {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) throw new Error('MONGO_URI não definido.');
  const filePath = process.argv[2] || process.env.INSA_XLSX_PATH || path.resolve(__dirname, '../../data/insa_tca.xlsx');
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 15000 });
  const result = await importarAlimentosInsa(filePath);
  console.log(JSON.stringify(result, null, 2));
};

executar()
  .catch((error) => {
    console.error(`Erro ao importar alimentos INSA: ${(error as Error).message}`);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());

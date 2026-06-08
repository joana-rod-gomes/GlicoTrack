import fs = require('fs');
import path = require('path');

let loaded = false;

const loadEnv = () => {
  if (loaded) {
    return;
  }

  const envPath = path.resolve(__dirname, '../../.env');

  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);

    for (const line of lines) {
      const trimmed = line.trim();

      if (!trimmed || trimmed.startsWith('#')) {
        continue;
      }

      const separatorIndex = trimmed.indexOf('=');

      if (separatorIndex === -1) {
        continue;
      }

      const key = trimmed.slice(0, separatorIndex).trim();
      const rawValue = trimmed.slice(separatorIndex + 1).trim();
      const value = rawValue.replace(/^["']|["']$/g, '');

      if (key && process.env[key] === undefined) {
        process.env[key] = value;
      }
    }
  }

  loaded = true;
};

const getJwtSecret = () => {
  loadEnv();

  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error('JWT_SECRET nao definido no .env');
  }

  return secret;
};

module.exports = {
  loadEnv,
  getJwtSecret
};

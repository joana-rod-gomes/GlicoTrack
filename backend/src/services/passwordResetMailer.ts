const nodemailer = require('nodemailer');
const { loadEnv } = require('../config/env');

const getEmailConfig = () => {
  loadEnv();

  const host = process.env.EMAIL_HOST;
  const port = Number(process.env.EMAIL_PORT);
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS;
  const from = process.env.EMAIL_FROM;

  if (!host || !Number.isInteger(port) || !user || !pass || !from) {
    return null;
  }

  return { host, port, user, pass, from };
};

const sendPasswordResetLink = async (email: string, resetLink: string, expiresInMinutes = 30) => {
  const config = getEmailConfig();

  if (!config) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Configuracao de email incompleta');
    }

    console.log(`[password-reset:development] ${resetLink}`);
    return;
  }

  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.port === 465,
    auth: {
      user: config.user,
      pass: config.pass
    }
  });

  await transporter.sendMail({
    from: config.from,
    to: email,
    subject: 'GlycoTrack - Alterar palavra-passe',
    text: [
      'Recebemos um pedido para alterar a palavra-passe da sua conta GlycoTrack.',
      `Abra este link nos próximos ${expiresInMinutes} minutos: ${resetLink}`,
      'Se não efetuou este pedido, pode ignorar este email.'
    ].join('\n\n'),
    html: `
      <h2>Alterar palavra-passe</h2>
      <p>Recebemos um pedido para alterar a palavra-passe da sua conta GlycoTrack.</p>
      <p><a href="${resetLink}">Definir nova palavra-passe</a></p>
      <p>Este link é válido durante ${expiresInMinutes} minutos e só pode ser utilizado uma vez.</p>
      <p>Se não efetuou este pedido, pode ignorar este email.</p>
    `
  });
};

module.exports = { sendPasswordResetLink };

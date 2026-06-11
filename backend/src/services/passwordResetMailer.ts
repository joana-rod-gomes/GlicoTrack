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
    subject: 'GlycoTrack - Repor palavra-passe',
    text: [
      'Olá!',
      'Recebemos um pedido para redefinir a sua palavra-passe.',
      'Para voltar a aceder à sua conta, abra o link abaixo:',
      resetLink,
      `Por segurança, este link expira em ${expiresInMinutes} minutos.`,
      'Se não pediu esta alteração, pode ignorar este email.',
      'Este email foi enviado automaticamente pela GlicoTrack. Por favor, não responda diretamente a esta mensagem.'
    ].join('\n\n'),
    html: `
      <!doctype html>
      <html lang="pt">
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <title>Repor palavra-passe</title>
        </head>
        <body style="margin:0; padding:0; background-color:#f3f7f5; color:#24332e; font-family:Arial, Helvetica, sans-serif;">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:#f3f7f5;">
            <tr>
              <td align="center" style="padding:40px 16px;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:560px;">
                  <tr>
                    <td align="center" style="padding:0 0 28px;">
                      <div style="color:#214f43; font-size:27px; font-weight:700; letter-spacing:5px; line-height:1.2;">
                        GlicoTrack
                      </div>
                    </td>
                  </tr>
                  <tr>
                    <td style="background-color:#ffffff; border:1px solid #dce8e2; border-radius:10px; padding:42px 42px 38px;">
                      <h1 style="margin:0 0 24px; color:#214f43; font-size:24px; font-weight:600; line-height:1.3;">
                        Olá!
                      </h1>
                      <p style="margin:0 0 16px; color:#33443d; font-size:16px; line-height:1.7;">
                        Recebemos um pedido para redefinir a sua palavra-passe.
                      </p>
                      <p style="margin:0 0 28px; color:#5c6f67; font-size:15px; line-height:1.7;">
                        Para voltar a aceder à sua conta, clique no botão abaixo.
                      </p>
                      <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                        <tr>
                          <td bgcolor="#214f43" style="border-radius:6px;">
                            <a href="${resetLink}" target="_blank" style="background-color:#214f43; border:1px solid #214f43; border-radius:6px; color:#ffffff; display:inline-block; font-size:15px; font-weight:700; line-height:1; padding:15px 24px; text-decoration:none;">
                              Atualizar palavra-passe
                            </a>
                          </td>
                        </tr>
                      </table>
                      <div style="border-top:1px solid #e5ede9; margin:34px 0 24px;"></div>
                      <p style="margin:0 0 12px; color:#5c6f67; font-size:14px; line-height:1.7;">
                        Por segurança, este link expira em ${expiresInMinutes} minutos e só pode ser utilizado uma vez.
                      </p>
                      <p style="margin:0; color:#5c6f67; font-size:14px; line-height:1.7;">
                        Se não pediu esta alteração, pode ignorar este email.
                      </p>
                    </td>
                  </tr>
                  <tr>
                    <td align="center" style="padding:24px 20px 0; color:#71827a; font-size:12px; line-height:1.7;">
                      Este email foi enviado automaticamente pela GlicoTrack.<br>
                      Por favor, não responda diretamente a esta mensagem.<br>
                      <span style="display:inline-block; padding-top:8px;">&copy; GlicoTrack</span>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
      </html>
    `
  });
};

module.exports = { sendPasswordResetLink };

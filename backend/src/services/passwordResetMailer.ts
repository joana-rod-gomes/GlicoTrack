const sendPasswordResetLink = async (email: string, resetLink: string) => {
  // Integrar aqui o fornecedor SMTP/transacional quando estiver configurado.
  if (process.env.NODE_ENV !== 'production') {
    console.log(`[password-reset] Link para ${email}: ${resetLink}`);
    return;
  }

  throw new Error('Serviço de email não configurado');
};

module.exports = { sendPasswordResetLink };

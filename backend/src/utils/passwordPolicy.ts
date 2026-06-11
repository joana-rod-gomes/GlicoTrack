const passwordPolicyMessage =
  'A palavra-passe deve ter pelo menos 8 caracteres, uma letra, um número e um carácter especial.';

const validatePasswordStrength = (password: unknown) => {
  const value = typeof password === 'string' ? password : '';
  const requirements = {
    minLength: value.length >= 8,
    hasLetter: /[A-Za-z]/.test(value),
    hasNumber: /\d/.test(value),
    hasSpecialCharacter: /[^A-Za-z0-9]/.test(value)
  };

  return {
    valid: Object.values(requirements).every(Boolean),
    requirements,
    message: passwordPolicyMessage
  };
};

const isStrongPassword = (password: unknown) => validatePasswordStrength(password).valid;

module.exports = { passwordPolicyMessage, validatePasswordStrength, isStrongPassword };

import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export const PASSWORD_POLICY_MESSAGE =
  'A palavra-passe deve ter pelo menos 8 caracteres, uma letra, um número e um carácter especial.';

export interface PasswordPolicyResult {
  minLength: boolean;
  hasLetter: boolean;
  hasNumber: boolean;
  hasSpecialCharacter: boolean;
  valid: boolean;
}

export const evaluatePasswordPolicy = (password: string): PasswordPolicyResult => {
  const value = String(password || '');
  const requirements = {
    minLength: value.length >= 8,
    hasLetter: /[A-Za-z]/.test(value),
    hasNumber: /\d/.test(value),
    hasSpecialCharacter: /[^A-Za-z0-9]/.test(value)
  };

  return { ...requirements, valid: Object.values(requirements).every(Boolean) };
};

export const isStrongPassword = (password: string): boolean => evaluatePasswordPolicy(password).valid;

export const strongPasswordValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = String(control.value || '');
  return !value || isStrongPassword(value) ? null : { strongPassword: true };
};

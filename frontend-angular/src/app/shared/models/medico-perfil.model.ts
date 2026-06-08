export interface PerfilMedico {
  id: string;
  nome: string;
  email: string;
  numeroCedulaProfissional: string;
  role: string;
  ativo?: boolean;
  createdAt?: string;
}

export interface AtualizarPerfilMedicoPayload {
  nome: string;
  email: string;
  numeroCedulaProfissional: string;
}

export interface AlterarPasswordPayload {
  passwordAtual: string;
  novaPassword: string;
  confirmarPassword: string;
}

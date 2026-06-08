export interface PerfilMedico {
  id: string;
  nome: string;
  email: string;
  numeroCedulaProfissional: string;
  role: string;
  ativo?: boolean;
  createdAt?: string;
}

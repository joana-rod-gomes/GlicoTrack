export interface MedicoPaciente {
  pacienteId: string;
  id: string;
  nome: string;
  email: string;
  dataNascimento?: string;
  alertasAtivos: number;
  ultimoRegisto?: string;
}

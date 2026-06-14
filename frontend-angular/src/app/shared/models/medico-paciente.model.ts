export interface MedicoPaciente {
  pacienteId: string;
  id: string;
  nome: string;
  email: string;
  dataNascimento?: string;
  alertasAtivos: number;
  diasComAlertas: number;
  ultimoRegisto?: string;
}

export interface MedicoPaciente {
  id: string;
  nome: string;
  email: string;
  tipoDiabetes: string;
  dataNascimento?: string;
  alertasAtivos: number;
  ultimoRegisto?: string;
}

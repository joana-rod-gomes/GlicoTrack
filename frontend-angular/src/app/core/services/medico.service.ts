import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, delay, map, of } from 'rxjs';
import { MedicoPaciente } from '../../shared/models/medico-paciente.model';
import { ApiService } from './api.service';

interface PacienteApiResponse {
  _id: string;
  userId?: { name?: string; email?: string };
  dataNascimento?: string;
  tipoDiabetes?: string;
  alertasAtivos?: number;
  ultimoRegisto?: string;
}

const PACIENTES_MOCK: MedicoPaciente[] = [
  { id: '1', nome: 'Ana Silva', email: 'ana.silva@email.com', tipoDiabetes: 'Tipo 2', dataNascimento: '1978-04-12', alertasAtivos: 2, ultimoRegisto: '2026-06-08' },
  { id: '2', nome: 'Carlos Mendes', email: 'carlos.mendes@email.com', tipoDiabetes: 'Tipo 2', dataNascimento: '1969-11-03', alertasAtivos: 0, ultimoRegisto: '2026-06-07' },
  { id: '3', nome: 'Maria Oliveira', email: 'maria.oliveira@email.com', tipoDiabetes: 'Tipo 1', dataNascimento: '1985-01-22', alertasAtivos: 1, ultimoRegisto: '2026-06-06' }
];

@Injectable({ providedIn: 'root' })
export class MedicoService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(ApiService);

  getPacientesDoMedico(): Observable<MedicoPaciente[]> {
    // Temporário: trocar por getPacientesDaApi() quando a API incluir os dados clínicos da listagem.
    return of(PACIENTES_MOCK).pipe(delay(350));
  }

  private getPacientesDaApi(): Observable<MedicoPaciente[]> {
    return this.http.get<PacienteApiResponse[]>(`${this.api.baseUrl}/api/pacientes`).pipe(
      map((pacientes) => pacientes.map((paciente) => ({
        id: paciente._id,
        nome: paciente.userId?.name || 'Nome não disponível',
        email: paciente.userId?.email || 'Email não disponível',
        tipoDiabetes: paciente.tipoDiabetes || 'Não registado',
        dataNascimento: paciente.dataNascimento,
        alertasAtivos: paciente.alertasAtivos || 0,
        ultimoRegisto: paciente.ultimoRegisto
      })))
    );
  }
}

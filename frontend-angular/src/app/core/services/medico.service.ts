import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, delay, of } from 'rxjs';
import {
  AlertaPaciente,
  AtividadePaciente,
  InsulinaPaciente,
  MedicoPacienteDetalhes,
  RefeicaoPaciente,
  ResumoPaciente
} from '../../shared/models/medico-paciente-detalhes.model';
import { MedicoPaciente } from '../../shared/models/medico-paciente.model';
import { ApiService } from './api.service';

const PACIENTES_MOCK: MedicoPacienteDetalhes[] = [
  {
    id: '1',
    nome: 'Ana Silva',
    email: 'ana.silva@email.com',
    tipoDiabetes: 'Tipo 2',
    dataNascimento: '1978-04-12',
    alertasAtivos: 2,
    ultimoRegisto: '2026-06-08',
    medicoResponsavel: 'Dr. João Martins',
    estado: 'Com alertas ativos'
  },
  {
    id: '2',
    nome: 'Carlos Mendes',
    email: 'carlos.mendes@email.com',
    tipoDiabetes: 'Tipo 2',
    dataNascimento: '1969-11-03',
    alertasAtivos: 0,
    ultimoRegisto: '2026-06-07',
    medicoResponsavel: 'Dr. João Martins',
    estado: 'Sem alertas ativos'
  },
  {
    id: '3',
    nome: 'Maria Oliveira',
    email: 'maria.oliveira@email.com',
    tipoDiabetes: 'Tipo 1',
    dataNascimento: '1985-01-22',
    alertasAtivos: 1,
    ultimoRegisto: '2026-06-06',
    medicoResponsavel: 'Dr. João Martins',
    estado: 'Com alertas ativos'
  }
];

const RESUMOS_MOCK: Record<string, ResumoPaciente> = {
  '1': { refeicoesRegistadas: 12, administracoesInsulina: 5, atividadesFisicas: 3, alertasAtivos: 2 },
  '2': { refeicoesRegistadas: 8, administracoesInsulina: 0, atividadesFisicas: 4, alertasAtivos: 0 },
  '3': { refeicoesRegistadas: 15, administracoesInsulina: 11, atividadesFisicas: 2, alertasAtivos: 1 }
};

const ALERTAS_MOCK: Record<string, AlertaPaciente[]> = {
  '1': [
    { id: 'a1', tipo: 'Excesso de hidratos de carbono', descricao: 'Consumo acima do limite recomendado no almoço.', data: '2026-06-08', gravidade: 'Moderado' },
    { id: 'a2', tipo: 'Falta de registo de insulina', descricao: 'Não foi registada administração de insulina após o jantar.', data: '2026-06-07', gravidade: 'Crítico' }
  ],
  '2': [],
  '3': [
    { id: 'a3', tipo: 'Atividade física reduzida', descricao: 'Atividade semanal abaixo do objetivo definido.', data: '2026-06-06', gravidade: 'Baixo' }
  ]
};

const REFEICOES_MOCK: Record<string, RefeicaoPaciente[]> = {
  '1': [
    { id: 'r1', dataHora: '2026-06-08T12:45:00', tipo: 'Almoço', hidratosCarbono: 92, acucares: 18, avaliacao: 'Não adequada' },
    { id: 'r2', dataHora: '2026-06-08T08:10:00', tipo: 'Pequeno-almoço', hidratosCarbono: 42, acucares: 7, avaliacao: 'Adequada' },
    { id: 'r3', dataHora: '2026-06-07T20:15:00', tipo: 'Jantar', hidratosCarbono: 61, acucares: 11, avaliacao: 'Moderada' }
  ],
  '2': [
    { id: 'r4', dataHora: '2026-06-07T19:50:00', tipo: 'Jantar', hidratosCarbono: 48, acucares: 8, avaliacao: 'Adequada' }
  ],
  '3': [
    { id: 'r5', dataHora: '2026-06-06T13:05:00', tipo: 'Almoço', hidratosCarbono: 55, acucares: 9, avaliacao: 'Adequada' }
  ]
};

const INSULINA_MOCK: Record<string, InsulinaPaciente[]> = {
  '1': [
    { id: 'i1', dataHora: '2026-06-08T12:35:00', tipo: 'Rápida', dose: 6, associadaRefeicao: 'Almoço', observacoes: 'Administração antes da refeição.' },
    { id: 'i2', dataHora: '2026-06-08T08:00:00', tipo: 'Rápida', dose: 4, associadaRefeicao: 'Pequeno-almoço', observacoes: 'Sem observações.' }
  ],
  '2': [],
  '3': [
    { id: 'i3', dataHora: '2026-06-06T12:55:00', tipo: 'Rápida', dose: 5, associadaRefeicao: 'Almoço', observacoes: 'Dose habitual.' }
  ]
};

const ATIVIDADES_MOCK: Record<string, AtividadePaciente[]> = {
  '1': [
    { id: 'at1', dataHora: '2026-06-07T18:30:00', tipo: 'Caminhada', duracaoMinutos: 35, intensidade: 'Moderada', caloriasEstimadas: 180 },
    { id: 'at2', dataHora: '2026-06-05T07:45:00', tipo: 'Bicicleta', duracaoMinutos: 25, intensidade: 'Moderada', caloriasEstimadas: 210 }
  ],
  '2': [
    { id: 'at3', dataHora: '2026-06-07T09:00:00', tipo: 'Caminhada', duracaoMinutos: 45, intensidade: 'Baixa', caloriasEstimadas: 170 }
  ],
  '3': []
};

@Injectable({ providedIn: 'root' })
export class MedicoService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(ApiService);

  getPacientesDoMedico(): Observable<MedicoPaciente[]> {
    return this.mock(PACIENTES_MOCK);
  }

  getPacienteById(id: string): Observable<MedicoPacienteDetalhes | null> {
    return this.mock(PACIENTES_MOCK.find((paciente) => paciente.id === id) || null);
  }

  getResumoPaciente(id: string): Observable<ResumoPaciente> {
    return this.mock(RESUMOS_MOCK[id] || { refeicoesRegistadas: 0, administracoesInsulina: 0, atividadesFisicas: 0, alertasAtivos: 0 });
  }

  getAlertasPaciente(id: string): Observable<AlertaPaciente[]> {
    return this.mock(ALERTAS_MOCK[id] || []);
  }

  getRefeicoesPaciente(id: string): Observable<RefeicaoPaciente[]> {
    return this.mock(REFEICOES_MOCK[id] || []);
  }

  getInsulinaPaciente(id: string): Observable<InsulinaPaciente[]> {
    return this.mock(INSULINA_MOCK[id] || []);
  }

  getAtividadesPaciente(id: string): Observable<AtividadePaciente[]> {
    return this.mock(ATIVIDADES_MOCK[id] || []);
  }

  exportarPacienteXML(id: string): Observable<string> {
    const paciente = PACIENTES_MOCK.find((item) => item.id === id);
    const xml = paciente
      ? `<?xml version="1.0" encoding="UTF-8"?>\n<paciente id="${paciente.id}">\n  <nome>${paciente.nome}</nome>\n  <email>${paciente.email}</email>\n  <tipoDiabetes>${paciente.tipoDiabetes}</tipoDiabetes>\n</paciente>`
      : '';

    return this.mock(xml);
  }

  /*
   * Integração futura: substituir os mocks por GET /api/medico/pacientes/:id
   * e respetivos sub-recursos /resumo, /alertas, /refeicoes, /insulina,
   * /atividades e /export/xml usando this.http e this.api.baseUrl.
   */
  private mock<T>(value: T): Observable<T> {
    return of(value).pipe(delay(250));
  }
}

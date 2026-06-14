//Refeicoes

import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

@Injectable({
    providedIn: 'root'
})
export class PacienteService {
    private readonly http = inject(HttpClient);
    private readonly api = inject(ApiService);
    private readonly apiUrl = `${this.api.baseUrl}/api`;

    getRefeicoes(): Observable<any[]> {
        return this.http.get<any[]>(`${this.apiUrl}/refeicoes`);
    }

    getRefeicaoById(id: string): Observable<any> {
        return this.http.get<any>(`${this.apiUrl}/refeicoes/${id}`);
    }

    criarRefeicao(refeicao: any): Observable<any> {
        return this.http.post<any>(`${this.apiUrl}/refeicoes`, refeicao);
    }

    atualizarRefeicao(id: string, refeicao: any): Observable<any> {
        return this.http.put<any>(`${this.apiUrl}/refeicoes/${id}`, refeicao);
    }

    apagarRefeicao(id: string): Observable<any> {
        return this.http.delete<any>(`${this.apiUrl}/refeicoes/${id}`);
    }
    getAlimentos() {
        return this.http.get<any[]>(`${this.apiUrl}/alimentos`);
    }

    getInsulina() {
        return this.http.get<any[]>(`${this.apiUrl}/insulina`);
    }

    apagarInsulina(id: string) {
        return this.http.delete(`${this.apiUrl}/insulina/${id}`);

    }

    criarInsulina(dados: any) {
        return this.http.post(`${this.apiUrl}/insulina`, dados);
    }

    getInsulinaById(id: string) {
        return this.http.get<any>(`${this.apiUrl}/insulina/${id}`);
    }

    atualizarInsulina(id: string, dados: any) {
        return this.http.put(`${this.apiUrl}/insulina/${id}`, dados);
    }

    getAtividades() {
        return this.http.get<any[]>(`${this.apiUrl}/atividades`);
    }

    apagarAtividade(id: string) {
        return this.http.delete(`${this.apiUrl}/atividades/${id}`);
    }

    criarAtividade(dados: any) {
  return this.http.post(`${this.apiUrl}/atividades`, dados);
}

getAtividadeById(id: string) {
  return this.http.get<any>(`${this.apiUrl}/atividades/${id}`);
}

atualizarAtividade(id: string, dados: any) {
  return this.http.put(`${this.apiUrl}/atividades/${id}`, dados);
}

getAlertas() {
  return this.http.get<any[]>(`${this.apiUrl}/alertas`);
}

marcarAlertaVisualizado(id: string) {
  return this.http.put(`${this.apiUrl}/alertas/${id}`, {
    visualizado: true
  });
}

getPerfilPaciente() {
  return this.http.get<any>(`${this.apiUrl}/pacientes/perfil`);
}

atualizarPerfilPaciente(dados: any) {
  return this.http.put(`${this.apiUrl}/pacientes/perfil`, dados);
}
getPlanosRefeicoes() {
  return this.http.get<any[]>(`${this.apiUrl}/planos-refeicoes`);
}

getPlanoRefeicoesById(id: string) {
  return this.http.get<any>(`${this.apiUrl}/planos-refeicoes/${id}`);
}

}

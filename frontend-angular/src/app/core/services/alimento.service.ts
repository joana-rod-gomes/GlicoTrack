import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Alimento } from '../../shared/models/alimento.model';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class AlimentoService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(ApiService);
  private readonly url = `${this.api.baseUrl}/api/alimentos`;

  pesquisar(query = '', limit = 50): Observable<Alimento[]> {
    const params = new HttpParams().set('query', query).set('limit', limit);
    return this.http.get<Alimento[]>(`${this.url}/search`, { params });
  }

  obterPorId(id: string): Observable<Alimento> {
    return this.http.get<Alimento>(`${this.url}/${id}`);
  }

  sugestoes(limit = 50): Observable<Alimento[]> {
    const params = new HttpParams().set('limit', limit);
    return this.http.get<Alimento[]>(`${this.url}/sugestoes`, { params });
  }
}

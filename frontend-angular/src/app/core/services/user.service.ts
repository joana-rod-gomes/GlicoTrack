import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { User, UserRole } from '../../shared/models/user.model';

export interface UserPayload {
  name: string;
  email: string;
  password?: string;
  role: UserRole;
  ativo: boolean;
  numeroCedulaProfissional?: string;
}

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(ApiService);

  private getHeaders() {
    const token = localStorage.getItem('token') || '';

    return new HttpHeaders({
      Authorization: `Bearer ${token}`
    });
  }

  list(): Observable<User[]> {
    return this.http.get<User[]>(`${this.api.baseUrl}/api/users`, {
      headers: this.getHeaders()
    });
  }

  create(payload: UserPayload): Observable<unknown> {
    return this.http.post(`${this.api.baseUrl}/api/users/register`, payload, {
      headers: this.getHeaders()
    });
  }

  publicRegister(payload: UserPayload): Observable<unknown> {
    return this.http.post(`${this.api.baseUrl}/api/users/public-register`, payload);
  }

  update(id: string, payload: Partial<UserPayload>): Observable<unknown> {
    return this.http.put(`${this.api.baseUrl}/api/users/${id}`, payload, {
      headers: this.getHeaders()
    });
  }

  disable(id: string): Observable<unknown> {
    return this.update(id, { ativo: false });
  }
}
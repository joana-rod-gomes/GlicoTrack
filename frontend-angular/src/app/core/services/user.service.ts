import { HttpClient } from '@angular/common/http';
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

  list(): Observable<User[]> {
    return this.http.get<User[]>(`${this.api.baseUrl}/api/users`);
  }

  create(payload: UserPayload): Observable<unknown> {
    return this.http.post(`${this.api.baseUrl}/api/auth/register`, payload);
  }

  update(id: string, payload: Partial<UserPayload>): Observable<unknown> {
    return this.http.put(`${this.api.baseUrl}/api/users/${id}`, payload);
  }

  disable(id: string): Observable<unknown> {
    return this.update(id, { ativo: false });
  }
}

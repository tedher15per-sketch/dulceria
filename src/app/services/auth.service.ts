import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap, catchError } from 'rxjs/operators';
import { of } from 'rxjs';

export interface User {
  id: number;
  name: string;
  email: string;
  role: 'customer' | 'admin';
  avatar_url?: string;
  phone?: string;
}

interface AuthResponse {
  token: string;
  user: User;
}

import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly API = `${environment.apiUrl}/auth`;

  private _user = signal<User | null>(this.loadUser());
  private _token = signal<string | null>(localStorage.getItem('dulceria_token'));

  readonly user = this._user.asReadonly();
  readonly token = this._token.asReadonly();
  readonly isLoggedIn = computed(() => !!this._token());
  readonly isAdmin = computed(() => this._user()?.role === 'admin');

  constructor(private http: HttpClient, private router: Router) {}

  login(email: string, password: string) {
    return this.http.post<AuthResponse>(`${this.API}/login`, { email, password }).pipe(
      tap(res => this.saveSession(res)),
      catchError(err => { throw err.error?.error || 'Error al iniciar sesión'; })
    );
  }

  register(name: string, email: string, password: string, phone?: string) {
    return this.http.post<AuthResponse>(`${this.API}/register`, { name, email, password, phone }).pipe(
      tap(res => this.saveSession(res)),
      catchError(err => { throw err.error?.error || 'Error al registrarse'; })
    );
  }

  logout() {
    localStorage.removeItem('dulceria_token');
    localStorage.removeItem('dulceria_user');
    this._token.set(null);
    this._user.set(null);
    this.router.navigate(['/']);
  }

  private saveSession(res: AuthResponse) {
    localStorage.setItem('dulceria_token', res.token);
    localStorage.setItem('dulceria_user', JSON.stringify(res.user));
    this._token.set(res.token);
    this._user.set(res.user);
  }

  private loadUser(): User | null {
    try {
      const raw = localStorage.getItem('dulceria_user');
      return raw && raw !== 'undefined' ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  getAuthHeaders() {
    return { Authorization: `Bearer ${this._token()}` };
  }
}

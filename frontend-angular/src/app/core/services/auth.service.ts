import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, LoginResponse, User } from '../../models/api.models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly tokenKey = 'saet_token';
  currentUser = signal<User | null>(this.getStoredUser());

  constructor(private http: HttpClient, private router: Router) {}

  login(usuario: string, password: string) {
    return this.http.post<ApiResponse<LoginResponse>>(`${environment.apiUrl}/auth/login`, { usuario, password }).pipe(
      tap(res => {
        localStorage.setItem(this.tokenKey, res.data.token);
        localStorage.setItem('saet_user', JSON.stringify(res.data.user));
        this.currentUser.set(res.data.user);
      })
    );
  }

  token(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  isLoggedIn(): boolean {
    const token = this.token();
    if (!token) return false;
    if (this.isTokenExpired(token)) {
      this.clearSession();
      return false;
    }
    return true;
  }

  logout(): void {
    this.clearSession();
    this.router.navigate(['/login']);
  }

  private clearSession(): void {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem('saet_user');
    this.currentUser.set(null);
  }

  private getStoredUser(): User | null {
    try {
      const raw = localStorage.getItem('saet_user');
      return raw ? JSON.parse(raw) as User : null;
    } catch {
      localStorage.removeItem('saet_user');
      return null;
    }
  }

  private isTokenExpired(token: string): boolean {
    try {
      const payload = JSON.parse(atob(token.split('.')[1] || '')) as { exp?: number };
      return typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now();
    } catch {
      return true;
    }
  }
}

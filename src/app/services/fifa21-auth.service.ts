import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable, tap } from 'rxjs';
import { FIFA21_API_URL, FIFA21_TOKEN_KEY } from '../config';

export interface LoginResponse {
  access_token: string;
}

export interface SignUpResponse {
  message: string;
}

export interface ApiMessageResponse {
  message: string;
}

export interface AuthUser {
  id: number;
  email: string;
}

@Injectable({
  providedIn: 'root',
})
export class Fifa21AuthService {
  private readonly apiUrl = FIFA21_API_URL;
  private readonly tokenKey = FIFA21_TOKEN_KEY;

  constructor(private readonly http: HttpClient) {}

  signUp(email: string, password: string): Observable<SignUpResponse> {
    return this.http.post<SignUpResponse>(`${this.apiUrl}/auth/signup`, {
      email,
      password,
    });
  }

  recoverPassword(email: string): Observable<ApiMessageResponse> {
    return this.http.post<ApiMessageResponse>(`${this.apiUrl}/auth/recover`, {
      email,
    });
  }

  resetPassword(token: string, password: string): Observable<ApiMessageResponse> {
    return this.http.post<ApiMessageResponse>(`${this.apiUrl}/auth/reset`, {
      token,
      password,
    });
  }

  confirmEmail(token: string): Observable<ApiMessageResponse> {
    return this.http.get<ApiMessageResponse>(
      `${this.apiUrl}/auth/confirm?token=${encodeURIComponent(token)}`,
    );
  }

  login(email: string, password: string): Observable<string> {
    return this.http
      .post<LoginResponse>(`${this.apiUrl}/auth/login`, {
        email,
        password,
      })
      .pipe(
        tap((response) => {
          localStorage.setItem(this.tokenKey, response.access_token);
        }),
        map((response) => response.access_token),
      );
  }

  me(): Observable<AuthUser> {
    const token = this.getToken();
    const headers = new HttpHeaders({
      Authorization: `Bearer ${token}`,
    });

    return this.http.get<AuthUser>(`${this.apiUrl}/auth/me`, {
      headers,
    });
  }

  getToken(): string {
    return localStorage.getItem(this.tokenKey) ?? '';
  }

  isAuthenticated(): boolean {
    return this.getToken().trim().length > 0;
  }

  logout(): void {
    localStorage.removeItem(this.tokenKey);
  }
}

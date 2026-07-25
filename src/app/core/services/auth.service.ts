import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { EmployeeAccount, EmployeeRole } from '../models/employee.model';

const ACCESS_TOKEN_KEY = 'bk_access_token';
const REFRESH_TOKEN_KEY = 'bk_refresh_token';
const EMPLOYEE_KEY = 'bk_current_employee';

export const ROLE_HOME_ROUTE: Record<EmployeeRole, string> = {
  CASHIER: '/cashier/pos',
  MANAGER: '/manager',
  ADMIN: '/admin',
};

interface AuthResponse {
  access: string;
  refresh: string;
  employee: EmployeeAccount;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly employeeSignal = signal<EmployeeAccount | null>(this.readStoredEmployee());

  readonly currentUser = this.employeeSignal.asReadonly();
  readonly currentRole = computed<EmployeeRole | null>(() => this.employeeSignal()?.role ?? null);
  readonly isLoggedIn = computed(() => this.employeeSignal() !== null);

  private readStoredEmployee(): EmployeeAccount | null {
    try {
      const raw = localStorage.getItem(EMPLOYEE_KEY);
      return raw ? (JSON.parse(raw) as EmployeeAccount) : null;
    } catch {
      return null;
    }
  }

  private applyAuthResponse(res: AuthResponse): void {
    localStorage.setItem(ACCESS_TOKEN_KEY, res.access);
    localStorage.setItem(REFRESH_TOKEN_KEY, res.refresh);
    localStorage.setItem(EMPLOYEE_KEY, JSON.stringify(res.employee));
    this.employeeSignal.set(res.employee);
  }

  login(username: string, password: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${environment.apiUrl}/auth/login/`, { username, password })
      .pipe(tap((res) => this.applyAuthResponse(res)));
  }

  /** Logs in by scanning an employee's personal QR code instead of typing a password. */
  loginWithQrPayload(payload: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${environment.apiUrl}/auth/qr-login/`, { token: payload })
      .pipe(tap((res) => this.applyAuthResponse(res)));
  }

  refreshProfile(): Observable<EmployeeAccount> {
    return this.http.get<EmployeeAccount>(`${environment.apiUrl}/auth/me/`).pipe(
      tap((employee) => {
        localStorage.setItem(EMPLOYEE_KEY, JSON.stringify(employee));
        this.employeeSignal.set(employee);
      })
    );
  }

  logout(): void {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(EMPLOYEE_KEY);
    this.employeeSignal.set(null);
  }
}

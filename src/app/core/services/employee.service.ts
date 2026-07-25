import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { EmployeeAccount, EmployeeRole } from '../models/employee.model';

interface CreateAccountInput {
  username: string;
  password: string;
  role: EmployeeRole;
  first_name: string;
  last_name: string;
  position: string;
}

interface VerifyResult {
  valid: boolean;
  name?: string;
  detail?: string;
}

@Injectable({ providedIn: 'root' })
export class EmployeeService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}`;

  // ---- Admin: employee account management ----

  list(): Observable<EmployeeAccount[]> {
    return this.http.get<EmployeeAccount[]>(`${this.base}/employees/`);
  }

  create(input: CreateAccountInput): Observable<EmployeeAccount> {
    return this.http.post<EmployeeAccount>(`${this.base}/employees/`, input);
  }

  setActive(id: number, active: boolean): Observable<EmployeeAccount> {
    return this.http.post<EmployeeAccount>(`${this.base}/employees/${id}/set-active/`, { active });
  }

  resetPassword(id: number, password: string): Observable<{ detail: string }> {
    return this.http.post<{ detail: string }>(`${this.base}/employees/${id}/reset-password/`, { password });
  }

  // ---- Any employee: own profile ----

  getMe(): Observable<EmployeeAccount> {
    return this.http.get<EmployeeAccount>(`${this.base}/auth/me/`);
  }

  updateMe(data: FormData): Observable<EmployeeAccount> {
    return this.http.patch<EmployeeAccount>(`${this.base}/auth/me/`, data);
  }

  regenerateMyQr(): Observable<EmployeeAccount> {
    return this.http.post<EmployeeAccount>(`${this.base}/auth/me/regenerate-qr/`, {});
  }

  // ---- Cashier POS: manager verification ----

  verifyManagerQr(token: string): Observable<VerifyResult> {
    return this.http.post<VerifyResult>(`${this.base}/auth/verify-manager/`, { token });
  }
}

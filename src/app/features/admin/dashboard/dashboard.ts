import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  signal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Chart, registerables } from 'chart.js';
import { AuthService } from '../../../core/services/auth.service';
import { EmployeeService } from '../../../core/services/employee.service';
import { OrderService } from '../../../core/services/order.service';
import { EmployeeAccount, EmployeeRole } from '../../../core/models/employee.model';
import { SalesStats } from '../../../core/models/order.model';

Chart.register(...registerables);

type AdminTab = 'stats' | 'employees';

interface NewAccountForm {
  username: string;
  password: string;
  role: EmployeeRole;
  firstName: string;
  lastName: string;
  position: string;
}

const EMPTY_ACCOUNT_FORM: NewAccountForm = {
  username: '',
  password: '',
  role: 'CASHIER',
  firstName: '',
  lastName: '',
  position: '',
};

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard implements AfterViewInit, OnDestroy {
  @ViewChild('dailyCanvas') dailyCanvas?: ElementRef<HTMLCanvasElement>;
  @ViewChild('monthlyCanvas') monthlyCanvas?: ElementRef<HTMLCanvasElement>;
  @ViewChild('yearlyCanvas') yearlyCanvas?: ElementRef<HTMLCanvasElement>;

  protected readonly tab = signal<AdminTab>('stats');
  protected readonly accounts = signal<EmployeeAccount[]>([]);
  protected readonly stats = signal<SalesStats | null>(null);

  protected readonly showAccountForm = signal(false);
  protected readonly form = signal<NewAccountForm>({ ...EMPTY_ACCOUNT_FORM });

  protected readonly resettingId = signal<number | null>(null);
  protected readonly resetPasswordValue = signal('');

  private dailyChart: Chart | null = null;
  private monthlyChart: Chart | null = null;
  private yearlyChart: Chart | null = null;
  private viewReady = false;

  constructor(
    protected readonly auth: AuthService,
    private readonly employees: EmployeeService,
    private readonly orders: OrderService,
    private readonly snackBar: MatSnackBar,
    private readonly router: Router
  ) {
    this.refreshAccounts();
    this.refreshStats();
  }

  ngAfterViewInit(): void {
    this.viewReady = true;
    const s = this.stats();
    if (s) this.renderCharts(s);
  }

  private refreshAccounts(): void {
    this.employees.list().subscribe((accounts) => this.accounts.set(accounts));
  }

  private refreshStats(): void {
    this.orders.getSalesStats().subscribe((stats) => {
      this.stats.set(stats);
      if (this.viewReady) this.renderCharts(stats);
    });
  }

  private renderCharts(stats: SalesStats): void {
    this.renderDaily(stats);
    this.renderMonthly(stats);
    this.renderYearly(stats);
  }

  private renderDaily(stats: SalesStats): void {
    const canvas = this.dailyCanvas?.nativeElement;
    if (!canvas) return;
    this.dailyChart?.destroy();
    this.dailyChart = new Chart(canvas, {
      type: 'line',
      data: {
        labels: stats.daily.map((d) => d.label),
        datasets: [
          {
            label: 'Daily revenue',
            data: stats.daily.map((d) => d.revenue),
            borderColor: '#4E342E',
            backgroundColor: 'rgba(78,52,46,0.12)',
            tension: 0.35,
            fill: true,
          },
        ],
      },
      options: { responsive: true, plugins: { legend: { display: false } } },
    });
  }

  private renderMonthly(stats: SalesStats): void {
    const canvas = this.monthlyCanvas?.nativeElement;
    if (!canvas) return;
    this.monthlyChart?.destroy();
    this.monthlyChart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: stats.monthly.map((m) => m.label),
        datasets: [
          {
            label: 'Monthly revenue',
            data: stats.monthly.map((m) => m.revenue),
            backgroundColor: '#6F4E37',
            borderRadius: 6,
          },
        ],
      },
      options: { responsive: true, plugins: { legend: { display: false } } },
    });
  }

  private renderYearly(stats: SalesStats): void {
    const canvas = this.yearlyCanvas?.nativeElement;
    if (!canvas) return;
    this.yearlyChart?.destroy();
    this.yearlyChart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: stats.yearly.map((y) => y.label),
        datasets: [
          {
            label: 'Yearly revenue',
            data: stats.yearly.map((y) => y.revenue),
            backgroundColor: '#C49A6C',
            borderRadius: 6,
          },
        ],
      },
      options: { responsive: true, plugins: { legend: { display: false } } },
    });
  }

  setTab(tab: AdminTab): void {
    this.tab.set(tab);
    if (tab === 'employees') this.refreshAccounts();
  }

  // ---- Employee management ----

  openCreateAccount(): void {
    this.form.set({ ...EMPTY_ACCOUNT_FORM });
    this.showAccountForm.set(true);
  }

  closeAccountForm(): void {
    this.showAccountForm.set(false);
  }

  updateForm<K extends keyof NewAccountForm>(key: K, value: NewAccountForm[K]): void {
    this.form.update((f) => ({ ...f, [key]: value }));
  }

  createAccount(): void {
    const f = this.form();
    if (!f.username.trim() || !f.password.trim() || !f.firstName.trim()) {
      this.snackBar.open('Username, password, and first name are required.', 'Dismiss', {
        duration: 2500,
        panelClass: 'bk-snackbar',
      });
      return;
    }

    this.employees
      .create({
        username: f.username.trim(),
        password: f.password,
        role: f.role,
        first_name: f.firstName.trim(),
        last_name: f.lastName.trim(),
        position: f.position.trim() || f.role,
      })
      .subscribe({
        next: () => {
          this.snackBar.open(`${f.role} account "${f.username}" created`, 'Dismiss', {
            duration: 2500,
            panelClass: 'bk-snackbar',
          });
          this.showAccountForm.set(false);
          this.refreshAccounts();
        },
        error: (err) => {
          const detail =
            err?.error?.username?.[0] || err?.error?.password?.[0] || 'That username is already taken.';
          this.snackBar.open(detail, 'Dismiss', { duration: 3000, panelClass: 'bk-snackbar' });
        },
      });
  }

  toggleActive(account: EmployeeAccount): void {
    this.employees.setActive(account.id, !account.is_active).subscribe(() => this.refreshAccounts());
  }

  openResetPassword(id: number): void {
    this.resettingId.set(id);
    this.resetPasswordValue.set('');
  }

  confirmResetPassword(): void {
    const id = this.resettingId();
    if (!id || !this.resetPasswordValue().trim()) return;
    this.employees.resetPassword(id, this.resetPasswordValue().trim()).subscribe({
      next: () => {
        this.snackBar.open('Password reset', 'Dismiss', { duration: 2500, panelClass: 'bk-snackbar' });
        this.resettingId.set(null);
      },
      error: () => {
        this.snackBar.open('Could not reset password — check it meets the minimum requirements.', 'Dismiss', {
          duration: 3000,
          panelClass: 'bk-snackbar',
        });
      },
    });
  }

  logout(): void {
    this.auth.logout();
    this.router.navigateByUrl('/login');
  }

  ngOnDestroy(): void {
    this.dailyChart?.destroy();
    this.monthlyChart?.destroy();
    this.yearlyChart?.destroy();
  }
}

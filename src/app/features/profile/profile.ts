import { Component, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import QRCode from 'qrcode';
import { AuthService } from '../../core/services/auth.service';
import { EmployeeService } from '../../core/services/employee.service';
import { EmployeeAccount } from '../../core/models/employee.model';

@Component({
  selector: 'app-profile',
  imports: [MatIconModule],
  templateUrl: './profile.html',
  styleUrl: './profile.scss',
})
export class Profile {
  protected readonly account = signal<EmployeeAccount | null>(null);

  protected readonly firstName = signal('');
  protected readonly lastName = signal('');
  protected readonly position = signal('');
  protected readonly address = signal('');
  protected readonly contactNumber = signal('');
  protected readonly photoPreview = signal('');
  protected readonly photoFile = signal<File | null>(null);

  protected readonly qrDataUrl = signal<string | null>(null);

  constructor(
    protected readonly auth: AuthService,
    private readonly employees: EmployeeService,
    private readonly snackBar: MatSnackBar,
    private readonly router: Router
  ) {
    this.employees.getMe().subscribe((account) => this.applyAccount(account));
  }

  private applyAccount(account: EmployeeAccount): void {
    this.account.set(account);
    this.firstName.set(account.first_name);
    this.lastName.set(account.last_name);
    this.position.set(account.position);
    this.address.set(account.address);
    this.contactNumber.set(account.contact_number);
    this.photoPreview.set(account.photo ?? '');
  }

  onPhotoSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;

    this.photoFile.set(file);
    const reader = new FileReader();
    reader.onload = () => this.photoPreview.set(reader.result as string);
    reader.readAsDataURL(file);
  }

  saveProfile(): void {
    const fd = new FormData();
    fd.append('first_name', this.firstName().trim());
    fd.append('last_name', this.lastName().trim());
    fd.append('position', this.position().trim());
    fd.append('address', this.address().trim());
    fd.append('contact_number', this.contactNumber().trim());
    const file = this.photoFile();
    if (file) fd.append('photo', file);

    this.employees.updateMe(fd).subscribe({
      next: (account) => {
        this.applyAccount(account);
        this.snackBar.open('Profile updated', 'Dismiss', { duration: 2500, panelClass: 'bk-snackbar' });
      },
      error: () => {
        this.snackBar.open('Could not update profile.', 'Dismiss', { duration: 2500, panelClass: 'bk-snackbar' });
      },
    });
  }

  generateQr(): void {
    this.employees.regenerateMyQr().subscribe(async (account) => {
      this.account.set(account);
      this.qrDataUrl.set(
        await QRCode.toDataURL(`EMP:${account.qr_token}`, {
          width: 240,
          margin: 1,
          color: { dark: '#2E1F1A', light: '#F7F3EF' },
        })
      );
    });
  }

  downloadQr(): void {
    const dataUrl = this.qrDataUrl();
    const account = this.account();
    if (!dataUrl || !account) return;

    const link = document.createElement('a');
    link.download = `brews-ko-employee-qr-${account.username}.png`;
    link.href = dataUrl;
    link.click();
  }

  logout(): void {
    this.auth.logout();
    this.router.navigateByUrl('/login');
  }
}

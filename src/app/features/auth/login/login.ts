import { Component, ElementRef, OnDestroy, ViewChild, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { Html5Qrcode } from 'html5-qrcode';
import { AuthService, ROLE_HOME_ROUTE } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule, MatIconModule],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login implements OnDestroy {
  @ViewChild('qrScannerEl') qrScannerEl?: ElementRef<HTMLDivElement>;

  protected readonly username = signal('');
  protected readonly password = signal('');
  protected readonly error = signal<string | null>(null);

  protected readonly qrLoginOpen = signal(false);
  protected readonly qrCameraActive = signal(false);
  protected readonly qrCameraError = signal<string | null>(null);

  private scanner: Html5Qrcode | null = null;

  constructor(
    private readonly auth: AuthService,
    private readonly router: Router
  ) {}

  submit(): void {
    this.error.set(null);
    this.auth.login(this.username(), this.password()).subscribe({
      next: (res) => this.router.navigateByUrl(ROLE_HOME_ROUTE[res.employee.role]),
      error: () => this.error.set('Incorrect username or password.'),
    });
  }

  openQrLogin(): void {
    this.qrLoginOpen.set(true);
    this.qrCameraError.set(null);
  }

  async closeQrLogin(): Promise<void> {
    await this.stopQrCamera();
    this.qrLoginOpen.set(false);
  }

  async startQrCamera(): Promise<void> {
    if (!this.qrScannerEl) return;
    this.qrCameraError.set(null);

    try {
      this.scanner = new Html5Qrcode(this.qrScannerEl.nativeElement.id);
      await this.scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => this.handleQrPayload(decodedText),
        undefined
      );
      this.qrCameraActive.set(true);
    } catch {
      this.qrCameraError.set('Could not access the camera.');
      this.qrCameraActive.set(false);
    }
  }

  async stopQrCamera(): Promise<void> {
    if (this.scanner && this.qrCameraActive()) {
      await this.scanner.stop().catch(() => undefined);
      this.scanner.clear();
    }
    this.qrCameraActive.set(false);
  }

  private handleQrPayload(payload: string): void {
    this.auth.loginWithQrPayload(payload).subscribe({
      next: (res) => {
        this.stopQrCamera();
        this.qrLoginOpen.set(false);
        this.router.navigateByUrl(ROLE_HOME_ROUTE[res.employee.role]);
      },
      error: () => this.qrCameraError.set('That QR code is not linked to an active account.'),
    });
  }

  ngOnDestroy(): void {
    this.stopQrCamera();
  }
}

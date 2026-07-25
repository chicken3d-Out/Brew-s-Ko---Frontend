import {
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  computed,
  signal,
} from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Html5Qrcode } from 'html5-qrcode';
import { OrderService } from '../../../core/services/order.service';
import { AuthService } from '../../../core/services/auth.service';
import { EmployeeService } from '../../../core/services/employee.service';
import { ProductService } from '../../../core/services/product.service';
import { Product } from '../../../core/models/product.model';

interface DraftLine {
  code: string;
  name: string;
  price: number;
  quantity: number;
}

type PendingAction =
  | { kind: 'decrement'; code: string }
  | { kind: 'remove'; code: string }
  | { kind: 'void' };

@Component({
  selector: 'app-pos',
  imports: [CurrencyPipe, RouterLink, MatIconModule],
  templateUrl: './pos.html',
  styleUrl: './pos.scss',
})
export class Pos implements OnDestroy {
  @ViewChild('scannerEl') scannerEl?: ElementRef<HTMLDivElement>;
  @ViewChild('verifyScannerEl') verifyScannerEl?: ElementRef<HTMLDivElement>;

  protected readonly cameraActive = signal(false);
  protected readonly cameraError = signal<string | null>(null);
  protected readonly manualCode = signal('');
  protected readonly lookupError = signal<string | null>(null);

  protected readonly activeOrderNumber = signal<number | null>(null);
  protected readonly walkInMode = signal(false);
  protected readonly draftItems = signal<DraftLine[]>([]);
  protected readonly cashReceived = signal<number | null>(null);
  protected readonly walkInSearch = signal('');
  protected readonly completedOrders = signal<Set<number>>(new Set());

  // Snapshot of the last completed sale — decoupled from the live draft so
  // the success modal / printable receipt still has data after the POS
  // resets itself for the next transaction.
  protected readonly completedReceipt = signal<{
    orderNumber: number | null;
    items: DraftLine[];
    subtotal: number;
    cashReceived: number | null;
    change: number | null;
  } | null>(null);

  // Manager verification gate — required before reducing qty, removing an
  // item, or voiding the whole order.
  protected readonly pendingAction = signal<PendingAction | null>(null);
  protected readonly verifyCameraActive = signal(false);
  protected readonly verifyCameraError = signal<string | null>(null);
  protected readonly verifyManualCode = signal('');
  private verifyScanner: Html5Qrcode | null = null;

  protected readonly subtotal = computed(() =>
    this.draftItems().reduce((sum, line) => sum + line.price * line.quantity, 0)
  );

  protected readonly change = computed(() => {
    const received = this.cashReceived();
    if (received === null) return null;
    return received - this.subtotal();
  });

  protected readonly filteredCatalog = computed(() => {
    const term = this.walkInSearch().trim().toLowerCase();
    const all = this.catalog.products();
    if (!term) return all;
    return all.filter(
      (p) => p.name.toLowerCase().includes(term) || p.code.toLowerCase().includes(term)
    );
  });

  private scanner: Html5Qrcode | null = null;

  constructor(
    protected readonly auth: AuthService,
    private readonly orders: OrderService,
    private readonly catalog: ProductService,
    private readonly employees: EmployeeService,
    private readonly snackBar: MatSnackBar,
    private readonly router: Router
  ) {}

  async startCamera(): Promise<void> {
    if (!this.scannerEl) return;
    this.cameraError.set(null);

    try {
      this.scanner = new Html5Qrcode(this.scannerEl.nativeElement.id);
      await this.scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (decodedText) => this.handlePayload(decodedText),
        undefined
      );
      this.cameraActive.set(true);
    } catch {
      this.cameraError.set(
        'Could not access the camera. You can type the order slip number below instead.'
      );
      this.cameraActive.set(false);
    }
  }

  async stopCamera(): Promise<void> {
    if (this.scanner && this.cameraActive()) {
      await this.scanner.stop().catch(() => undefined);
      this.scanner.clear();
    }
    this.cameraActive.set(false);
  }

  submitManualCode(): void {
    if (this.manualCode().trim()) {
      this.handlePayload(this.manualCode().trim());
    }
  }

  private handlePayload(payload: string): void {
    const orderNumber = Number(payload.trim());
    if (!Number.isFinite(orderNumber)) {
      this.lookupError.set('That does not look like a valid order slip number.');
      return;
    }

    this.orders.lookupOrderSlip(orderNumber).subscribe({
      next: (order) => {
        this.lookupError.set(null);
        this.activeOrderNumber.set(order.order_number);
        this.draftItems.set(
          order.items.map((i) => ({ code: i.code, name: i.name, price: i.price, quantity: i.quantity }))
        );
        this.cashReceived.set(null);
        this.stopCamera();
      },
      error: () => this.lookupError.set('No order found with that slip number.'),
    });
  }

  startWalkInOrder(): void {
    this.activeOrderNumber.set(null);
    this.walkInMode.set(true);
    this.draftItems.set([]);
    this.cashReceived.set(null);
    this.lookupError.set(null);
  }

  addProduct(product: Product): void {
    this.draftItems.update((lines) => {
      const existing = lines.find((l) => l.code === product.code);
      if (existing) {
        return lines.map((l) =>
          l.code === product.code ? { ...l, quantity: l.quantity + 1 } : l
        );
      }
      return [...lines, { code: product.code, name: product.name, price: product.price, quantity: 1 }];
    });
  }

  incrementLine(code: string): void {
    // Adding more of an item needs no verification — only reductions/removal do.
    this.draftItems.update((lines) =>
      lines.map((l) => (l.code === code ? { ...l, quantity: l.quantity + 1 } : l))
    );
  }

  requestDecrement(code: string): void {
    this.openVerification({ kind: 'decrement', code });
  }

  requestRemove(code: string): void {
    this.openVerification({ kind: 'remove', code });
  }

  requestVoidOrder(): void {
    if (this.draftItems().length === 0) return;
    this.openVerification({ kind: 'void' });
  }

  private openVerification(action: PendingAction): void {
    this.pendingAction.set(action);
    this.verifyManualCode.set('');
    this.verifyCameraError.set(null);
  }

  async cancelVerification(): Promise<void> {
    await this.stopVerifyCamera();
    this.pendingAction.set(null);
  }

  async startVerifyCamera(): Promise<void> {
    if (!this.verifyScannerEl) return;
    this.verifyCameraError.set(null);

    try {
      this.verifyScanner = new Html5Qrcode(this.verifyScannerEl.nativeElement.id);
      await this.verifyScanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 200, height: 200 } },
        (decodedText) => this.attemptVerification(decodedText),
        undefined
      );
      this.verifyCameraActive.set(true);
    } catch {
      this.verifyCameraError.set(
        'Could not access the camera. Type the manager verification code instead.'
      );
      this.verifyCameraActive.set(false);
    }
  }

  async stopVerifyCamera(): Promise<void> {
    if (this.verifyScanner && this.verifyCameraActive()) {
      await this.verifyScanner.stop().catch(() => undefined);
      this.verifyScanner.clear();
    }
    this.verifyCameraActive.set(false);
  }

  submitVerifyManualCode(): void {
    if (this.verifyManualCode().trim()) {
      this.attemptVerification(this.verifyManualCode().trim());
    }
  }

  private attemptVerification(payload: string): void {
    this.employees.verifyManagerQr(payload).subscribe({
      next: (result) => {
        const action = this.pendingAction();
        if (action) this.executeAction(action);
        this.stopVerifyCamera();
        this.pendingAction.set(null);
        this.snackBar.open(`Verified by ${result.name}`, 'Dismiss', {
          duration: 2500,
          panelClass: 'bk-snackbar',
        });
      },
      error: () => {
        this.snackBar.open('That QR is not a valid manager verification.', 'Dismiss', {
          duration: 3000,
          panelClass: 'bk-snackbar',
        });
      },
    });
  }

  private executeAction(action: PendingAction): void {
    if (action.kind === 'decrement') {
      this.draftItems.update((lines) =>
        lines
          .map((l) => (l.code === action.code ? { ...l, quantity: l.quantity - 1 } : l))
          .filter((l) => l.quantity > 0)
      );
    } else if (action.kind === 'remove') {
      this.draftItems.update((lines) => lines.filter((l) => l.code !== action.code));
    } else if (action.kind === 'void') {
      this.draftItems.set([]);
      this.cashReceived.set(null);
    }
  }

  setCashReceived(value: string): void {
    const parsed = Number(value);
    this.cashReceived.set(Number.isFinite(parsed) && value !== '' ? parsed : null);
  }

  completeOrder(): void {
    if (this.draftItems().length === 0) return;

    const orderNumber = this.activeOrderNumber();
    const items = this.draftItems();
    const subtotal = this.subtotal();
    const cashReceived = this.cashReceived();
    const change = this.change();

    this.orders
      .completeOrder({
        order_number: orderNumber,
        items,
        cash_received: cashReceived,
      })
      .subscribe({
        next: () => {
          if (orderNumber !== null) {
            this.completedOrders.update((set) => new Set(set).add(orderNumber));
          }
          this.completedReceipt.set({ orderNumber, items, subtotal, cashReceived, change });
          this.newTransaction();
        },
        error: () => {
          this.snackBar.open('Could not complete this order — check your connection.', 'Dismiss', {
            duration: 3000,
            panelClass: 'bk-snackbar',
          });
        },
      });
  }

  printReceipt(): void {
    window.print();
  }

  closeSuccessModal(): void {
    this.completedReceipt.set(null);
  }

  newTransaction(): void {
    this.activeOrderNumber.set(null);
    this.walkInMode.set(false);
    this.draftItems.set([]);
    this.cashReceived.set(null);
    this.manualCode.set('');
    this.lookupError.set(null);
  }

  logout(): void {
    this.auth.logout();
    this.router.navigateByUrl('/login');
  }

  ngOnDestroy(): void {
    this.stopCamera();
    this.stopVerifyCamera();
  }
}

import { Component, ElementRef, ViewChild, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import QRCode from 'qrcode';
import { CartService } from '../../core/services/cart.service';
import { OrderService } from '../../core/services/order.service';
import { OrderSlipResult } from '../../core/models/order.model';

const SLIP_WIDTH = 420;
const ROW_HEIGHT = 26;
const QR_SIZE = 220;

@Component({
  selector: 'app-order-slip',
  imports: [CurrencyPipe, RouterLink, MatIconModule],
  templateUrl: './order-slip.html',
  styleUrl: './order-slip.scss',
})
export class OrderSlip {
  @ViewChild('slipCanvas') slipCanvas?: ElementRef<HTMLCanvasElement>;

  protected readonly placedOrder = signal<OrderSlipResult | null>(null);
  protected readonly generating = signal(false);

  constructor(
    protected readonly cart: CartService,
    private readonly orders: OrderService,
    private readonly snackBar: MatSnackBar
  ) {}

  generateSlip(): void {
    if (this.cart.items().length === 0 || this.generating()) return;
    this.generating.set(true);

    this.orders.createOrderSlip(this.cart.items()).subscribe({
      next: async (order) => {
        const qrDataUrl = await QRCode.toDataURL(String(order.order_number), {
          width: QR_SIZE,
          margin: 1,
          color: { dark: '#2E1F1A', light: '#F7F3EF' },
        });

        this.placedOrder.set(order);
        this.cart.clear();
        this.generating.set(false);

        // Wait a tick for the canvas element to render in the template, then draw.
        setTimeout(() => this.drawSlip(order, qrDataUrl), 0);
      },
      error: () => {
        this.generating.set(false);
        this.snackBar.open('Could not create your order slip — check your connection.', 'Dismiss', {
          duration: 3000,
          panelClass: 'bk-snackbar',
        });
      },
    });
  }

  private drawSlip(order: OrderSlipResult, qrDataUrl: string): void {
    const canvas = this.slipCanvas?.nativeElement;
    if (!canvas) return;

    const height = 200 + order.items.length * ROW_HEIGHT + QR_SIZE + 90;
    canvas.width = SLIP_WIDTH;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background
    ctx.fillStyle = '#F7F3EF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Header
    ctx.fillStyle = '#2E1F1A';
    ctx.textAlign = 'center';
    ctx.font = '600 26px Georgia, serif';
    ctx.fillText("Brew's Ko", SLIP_WIDTH / 2, 48);

    ctx.font = '500 14px monospace';
    ctx.fillStyle = '#6F4E37';
    ctx.fillText('ORDER SLIP', SLIP_WIDTH / 2, 70);

    ctx.font = '700 34px monospace';
    ctx.fillStyle = '#4E342E';
    ctx.fillText(`No. ${order.order_number}`, SLIP_WIDTH / 2, 112);

    // Divider
    let y = 134;
    this.drawDivider(ctx, y);
    y += 26;

    // Items
    ctx.textAlign = 'left';
    ctx.font = '400 14px sans-serif';
    for (const item of order.items) {
      ctx.fillStyle = '#3B2F2F';
      ctx.fillText(item.name, 28, y);
      ctx.textAlign = 'right';
      ctx.fillText(`x${item.quantity}`, SLIP_WIDTH - 28, y);
      ctx.textAlign = 'left';
      y += ROW_HEIGHT;
    }

    y += 4;
    this.drawDivider(ctx, y);
    y += 30;

    // Total
    ctx.font = '700 18px sans-serif';
    ctx.fillStyle = '#2E1F1A';
    ctx.fillText('Subtotal', 28, y);
    ctx.textAlign = 'right';
    ctx.font = '700 18px monospace';
    ctx.fillText(`P${order.subtotal.toFixed(2)}`, SLIP_WIDTH - 28, y);
    ctx.textAlign = 'center';

    y += 30;

    // QR code
    const qrImage = new Image();
    qrImage.onload = () => {
      ctx.drawImage(qrImage, (SLIP_WIDTH - QR_SIZE) / 2, y, QR_SIZE, QR_SIZE);
      ctx.font = '400 12px sans-serif';
      ctx.fillStyle = '#3B2F2F99';
      ctx.fillText('Show this to the cashier to claim your order', SLIP_WIDTH / 2, y + QR_SIZE + 26);
    };
    qrImage.src = qrDataUrl;
  }

  private drawDivider(ctx: CanvasRenderingContext2D, y: number): void {
    ctx.strokeStyle = '#4E342E1A';
    ctx.beginPath();
    ctx.moveTo(28, y);
    ctx.lineTo(SLIP_WIDTH - 28, y);
    ctx.stroke();
  }

  downloadSlip(): void {
    const canvas = this.slipCanvas?.nativeElement;
    const order = this.placedOrder();
    if (!canvas || !order) return;

    const link = document.createElement('a');
    link.download = `brews-ko-order-slip-${order.order_number}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }
}

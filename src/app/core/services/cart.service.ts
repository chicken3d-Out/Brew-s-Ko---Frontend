import { Injectable, computed, inject, signal } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { Product } from '../models/product.model';

export interface CartLine {
  product: Product;
  quantity: number;
}

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly snackBar = inject(MatSnackBar);
  private readonly router = inject(Router);

  private readonly lines = signal<CartLine[]>([]);
  private readonly discountAmount = signal(0);

  readonly items = this.lines.asReadonly();
  readonly discount = this.discountAmount.asReadonly();

  readonly itemCount = computed(() =>
    this.lines().reduce((sum, line) => sum + line.quantity, 0)
  );

  readonly subtotal = computed(() =>
    this.lines().reduce((sum, line) => sum + line.product.price * line.quantity, 0)
  );

  readonly total = computed(() => Math.max(0, this.subtotal() - this.discountAmount()));

  add(product: Product, quantity = 1): void {
    this.lines.update((current) => {
      const existing = current.find((line) => line.product.id === product.id);
      if (existing) {
        return current.map((line) =>
          line.product.id === product.id
            ? { ...line, quantity: line.quantity + quantity }
            : line
        );
      }
      return [...current, { product, quantity }];
    });

    const ref = this.snackBar.open(`${product.name} added to cart`, 'View Cart', {
      duration: 2500,
      horizontalPosition: 'right',
      verticalPosition: 'bottom',
      panelClass: 'bk-snackbar',
    });
    ref.onAction().subscribe(() => this.router.navigate(['/cart']));
  }

  updateQuantity(productId: number, quantity: number): void {
    if (quantity <= 0) {
      this.remove(productId);
      return;
    }
    this.lines.update((current) =>
      current.map((line) =>
        line.product.id === productId ? { ...line, quantity } : line
      )
    );
  }

  remove(productId: number): void {
    this.lines.update((current) => current.filter((line) => line.product.id !== productId));
  }

  applyDiscount(amount: number): void {
    this.discountAmount.set(Math.max(0, amount));
  }

  clear(): void {
    this.lines.set([]);
    this.discountAmount.set(0);
  }
}

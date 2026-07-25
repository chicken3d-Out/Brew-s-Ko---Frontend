import { Component } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { CartService } from '../../core/services/cart.service';

@Component({
  selector: 'app-cart',
  imports: [CurrencyPipe, RouterLink, MatIconModule],
  templateUrl: './cart.html',
  styleUrl: './cart.scss',
})
export class Cart {
  constructor(protected readonly cart: CartService) {}

  increment(productId: number, currentQuantity: number): void {
    this.cart.updateQuantity(productId, currentQuantity + 1);
  }

  decrement(productId: number, currentQuantity: number): void {
    this.cart.updateQuantity(productId, currentQuantity - 1);
  }
}

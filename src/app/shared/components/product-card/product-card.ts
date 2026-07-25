import { Component, EventEmitter, Output, input } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { Product } from '../../../core/models/product.model';
import { RatingStars } from '../rating-stars/rating-stars';

@Component({
  selector: 'app-product-card',
  imports: [CurrencyPipe, MatIconModule, RatingStars],
  templateUrl: './product-card.html',
  styleUrl: './product-card.scss',
})
export class ProductCard {
  readonly product = input.required<Product>();

  @Output() addToCart = new EventEmitter<Product>();

  onAdd(): void {
    if (this.product().available) {
      this.addToCart.emit(this.product());
    }
  }
}

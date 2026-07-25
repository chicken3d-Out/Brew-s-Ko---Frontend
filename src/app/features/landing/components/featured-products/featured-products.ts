import { Component, computed, signal } from '@angular/core';
import { ProductService } from '../../../../core/services/product.service';
import { CartService } from '../../../../core/services/cart.service';
import { Product } from '../../../../core/models/product.model';
import { ProductCard } from '../../../../shared/components/product-card/product-card';
import { SectionHeading } from '../../../../shared/components/section-heading/section-heading';

type ProductFilter = 'featured' | 'popular' | 'best_seller';

@Component({
  selector: 'app-featured-products',
  imports: [ProductCard, SectionHeading],
  templateUrl: './featured-products.html',
  styleUrl: './featured-products.scss',
})
export class FeaturedProducts {
  protected readonly filter = signal<ProductFilter>('featured');

  protected readonly tabs: { key: ProductFilter; label: string }[] = [
    { key: 'featured', label: 'Featured' },
    { key: 'popular', label: 'Popular' },
    { key: 'best_seller', label: 'Best Sellers' },
  ];

  protected readonly products = computed<Product[]>(() =>
    this.catalog.products().filter((product) => product[this.filter()])
  );

  constructor(
    protected readonly cart: CartService,
    private readonly catalog: ProductService
  ) {}

  setFilter(filter: ProductFilter): void {
    this.filter.set(filter);
  }

  onAddToCart(product: Product): void {
    this.cart.add(product);
  }
}

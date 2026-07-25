import { Component, computed, signal } from '@angular/core';
import { ProductService } from '../../core/services/product.service';
import { CartService } from '../../core/services/cart.service';
import { Product, ProductCategory } from '../../core/models/product.model';
import { ProductCard } from '../../shared/components/product-card/product-card';

@Component({
  selector: 'app-menu',
  imports: [ProductCard],
  templateUrl: './menu.html',
  styleUrl: './menu.scss',
})
export class Menu {
  protected readonly searchTerm = signal('');
  protected readonly activeCategory = signal<ProductCategory | 'All'>('All');

  protected readonly categories = computed(() => this.catalog.categories());

  protected readonly products = computed<Product[]>(() => {
    const term = this.searchTerm().trim().toLowerCase();
    const category = this.activeCategory();

    return this.catalog.products().filter((product) => {
      const matchesCategory = category === 'All' || product.category === category;
      const matchesSearch = !term || product.name.toLowerCase().includes(term);
      return matchesCategory && matchesSearch;
    });
  });

  constructor(
    protected readonly cart: CartService,
    private readonly catalog: ProductService
  ) {}

  onSearch(value: string): void {
    this.searchTerm.set(value);
  }

  setCategory(category: ProductCategory | 'All'): void {
    this.activeCategory.set(category);
  }

  onAddToCart(product: Product): void {
    this.cart.add(product);
  }
}

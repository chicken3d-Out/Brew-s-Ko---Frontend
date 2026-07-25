import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Product } from '../models/product.model';

interface CategoryDto {
  id: number;
  name: string;
}

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl;

  private readonly productsSignal = signal<Product[]>([]);
  private readonly categoryObjectsSignal = signal<CategoryDto[]>([]);

  readonly products = this.productsSignal.asReadonly();
  readonly categories = computed(() => this.categoryObjectsSignal().map((c) => c.name));

  constructor() {
    this.refreshProducts().subscribe();
    this.refreshCategories().subscribe();
  }

  refreshProducts(): Observable<Product[]> {
    return this.http
      .get<Product[]>(`${this.base}/products/`)
      .pipe(tap((products) => this.productsSignal.set(products)));
  }

  refreshCategories(): Observable<CategoryDto[]> {
    return this.http
      .get<CategoryDto[]>(`${this.base}/categories/`)
      .pipe(tap((categories) => this.categoryObjectsSignal.set(categories)));
  }

  findByCode(code: string): Product | undefined {
    return this.productsSignal().find((p) => p.code === code);
  }

  addProduct(formData: FormData): Observable<Product> {
    return this.http
      .post<Product>(`${this.base}/products/`, formData)
      .pipe(tap(() => this.refreshProducts().subscribe()));
  }

  updateProduct(id: number, formData: FormData): Observable<Product> {
    return this.http
      .patch<Product>(`${this.base}/products/${id}/`, formData)
      .pipe(tap(() => this.refreshProducts().subscribe()));
  }

  deleteProduct(id: number): Observable<void> {
    return this.http
      .delete<void>(`${this.base}/products/${id}/`)
      .pipe(tap(() => this.refreshProducts().subscribe()));
  }

  addCategory(name: string): void {
    if (!name.trim()) return;
    this.http.post(`${this.base}/categories/`, { name: name.trim() }).subscribe(() => {
      this.refreshCategories().subscribe();
    });
  }

  renameCategory(oldName: string, newName: string): void {
    const category = this.categoryObjectsSignal().find((c) => c.name === oldName);
    if (!category || !newName.trim()) return;
    this.http.patch(`${this.base}/categories/${category.id}/`, { name: newName.trim() }).subscribe(() => {
      this.refreshCategories().subscribe();
      this.refreshProducts().subscribe();
    });
  }

  deleteCategory(name: string): void {
    const category = this.categoryObjectsSignal().find((c) => c.name === name);
    if (!category) return;
    this.http.delete(`${this.base}/categories/${category.id}/`).subscribe(() => {
      this.refreshCategories().subscribe();
    });
  }
}

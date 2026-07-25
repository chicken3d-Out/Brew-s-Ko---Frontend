import { Component, computed, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { AuthService } from '../../../core/services/auth.service';
import { ProductService } from '../../../core/services/product.service';
import { OrderService } from '../../../core/services/order.service';
import { Product } from '../../../core/models/product.model';
import { Order, SalesReportRow } from '../../../core/models/order.model';

type ManagerTab = 'products' | 'categories' | 'orders' | 'reports';
type ReportPeriod = 'daily' | 'weekly' | 'monthly';

interface ProductFormState {
  id: number | null;
  code: string;
  name: string;
  description: string;
  category: string;
  price: number;
  stock: number;
  imagePreview: string; // preview only — the actual upload is `imageFile`
  imageFile: File | null;
  available: boolean;
  featured: boolean;
  popular: boolean;
  bestSeller: boolean;
}

const EMPTY_FORM: ProductFormState = {
  id: null,
  code: '',
  name: '',
  description: '',
  category: '',
  price: 0,
  stock: 0,
  imagePreview: '',
  imageFile: null,
  available: true,
  featured: false,
  popular: false,
  bestSeller: false,
};

@Component({
  selector: 'app-dashboard',
  imports: [CurrencyPipe, DatePipe, RouterLink, MatIconModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard {
  protected readonly tab = signal<ManagerTab>('products');

  protected readonly products = computed(() => this.catalog.products());
  protected readonly categories = computed(() => this.catalog.categories());

  protected readonly orderLog = signal<Order[]>([]);

  protected readonly newCategoryName = signal('');
  protected readonly renamingCategory = signal<string | null>(null);
  protected readonly renameValue = signal('');

  protected readonly showProductForm = signal(false);
  protected readonly form = signal<ProductFormState>({ ...EMPTY_FORM });

  protected readonly reportPeriod = signal<ReportPeriod>('daily');
  protected readonly reportRows = signal<SalesReportRow[]>([]);

  constructor(
    protected readonly auth: AuthService,
    private readonly catalog: ProductService,
    private readonly orders: OrderService,
    private readonly snackBar: MatSnackBar,
    private readonly router: Router
  ) {
    this.refreshOrderLog();
    this.refreshReport();
  }

  setTab(tab: ManagerTab): void {
    this.tab.set(tab);
    if (tab === 'orders') this.refreshOrderLog();
    if (tab === 'reports') this.refreshReport();
  }

  private refreshOrderLog(): void {
    this.orders.getOrderLog().subscribe((log) => this.orderLog.set(log));
  }

  private refreshReport(): void {
    this.orders.getSalesReport(this.reportPeriod()).subscribe((rows) => this.reportRows.set(rows));
  }

  // ---- Products ----

  openAddProduct(): void {
    this.form.set({ ...EMPTY_FORM, category: this.categories()[0] ?? '' });
    this.showProductForm.set(true);
  }

  openEditProduct(product: Product): void {
    this.form.set({
      id: product.id,
      code: product.code,
      name: product.name,
      description: product.description,
      category: product.category,
      price: product.price,
      stock: product.stock,
      imagePreview: product.image ?? '',
      imageFile: null,
      available: product.available,
      featured: product.featured,
      popular: product.popular,
      bestSeller: product.best_seller,
    });
    this.showProductForm.set(true);
  }

  closeProductForm(): void {
    this.showProductForm.set(false);
  }

  updateForm<K extends keyof ProductFormState>(key: K, value: ProductFormState[K]): void {
    this.form.update((f) => ({ ...f, [key]: value }));
  }

  onImageSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.updateForm('imageFile', file);
    const reader = new FileReader();
    reader.onload = () => this.updateForm('imagePreview', reader.result as string);
    reader.readAsDataURL(file);
  }

  private buildFormData(f: ProductFormState): FormData {
    const fd = new FormData();
    fd.append('code', f.code.trim());
    fd.append('name', f.name.trim());
    fd.append('description', f.description.trim());
    fd.append('category', f.category);
    fd.append('price', String(f.price));
    fd.append('stock', String(f.stock));
    fd.append('available', String(f.available));
    fd.append('featured', String(f.featured));
    fd.append('popular', String(f.popular));
    fd.append('best_seller', String(f.bestSeller));
    if (f.imageFile) fd.append('image', f.imageFile);
    return fd;
  }

  saveProduct(): void {
    const f = this.form();
    if (!f.name.trim() || !f.code.trim() || !f.category) {
      this.snackBar.open('Name, code, and category are required.', 'Dismiss', {
        duration: 2500,
        panelClass: 'bk-snackbar',
      });
      return;
    }

    const formData = this.buildFormData(f);
    const request = f.id
      ? this.catalog.updateProduct(f.id, formData)
      : this.catalog.addProduct(formData);

    request.subscribe({
      next: () => {
        this.snackBar.open(f.id ? 'Product updated' : 'Product added', 'Dismiss', {
          duration: 2000,
          panelClass: 'bk-snackbar',
        });
        this.showProductForm.set(false);
      },
      error: () => {
        this.snackBar.open('Could not save this product.', 'Dismiss', {
          duration: 2500,
          panelClass: 'bk-snackbar',
        });
      },
    });
  }

  deleteProduct(product: Product): void {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return;
    this.catalog.deleteProduct(product.id).subscribe(() => {
      this.snackBar.open('Product deleted', 'Dismiss', { duration: 2000, panelClass: 'bk-snackbar' });
    });
  }

  toggleAvailable(product: Product): void {
    const fd = new FormData();
    fd.append('available', String(!product.available));
    this.catalog.updateProduct(product.id, fd).subscribe();
  }

  // ---- Categories ----

  addCategory(): void {
    if (!this.newCategoryName().trim()) return;
    this.catalog.addCategory(this.newCategoryName().trim());
    this.newCategoryName.set('');
  }

  startRenameCategory(category: string): void {
    this.renamingCategory.set(category);
    this.renameValue.set(category);
  }

  confirmRenameCategory(): void {
    const oldName = this.renamingCategory();
    if (!oldName || !this.renameValue().trim()) return;
    this.catalog.renameCategory(oldName, this.renameValue().trim());
    this.renamingCategory.set(null);
  }

  deleteCategory(category: string): void {
    if (!window.confirm(`Delete category "${category}"? Products keep their existing category text.`)) return;
    this.catalog.deleteCategory(category);
  }

  // ---- Reports ----

  setReportPeriod(period: ReportPeriod): void {
    this.reportPeriod.set(period);
    this.refreshReport();
  }

  exportPdf(): void {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text("Brew's Ko — Sales Report", 14, 16);
    doc.setFontSize(10);
    doc.text(`Period: ${this.reportPeriod()}`, 14, 23);

    autoTable(doc, {
      startY: 28,
      head: [['Period', 'Orders', 'Revenue']],
      body: this.reportRows().map((r) => [r.period, String(r.orders), `P${r.revenue.toFixed(2)}`]),
    });

    doc.save(`brews-ko-sales-report-${this.reportPeriod()}.pdf`);
  }

  exportExcel(): void {
    const worksheet = XLSX.utils.json_to_sheet(
      this.reportRows().map((r) => ({ Period: r.period, Orders: r.orders, Revenue: r.revenue }))
    );
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Sales Report');
    XLSX.writeFile(workbook, `brews-ko-sales-report-${this.reportPeriod()}.xlsx`);
  }

  logout(): void {
    this.auth.logout();
    this.router.navigateByUrl('/login');
  }
}

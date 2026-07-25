import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CartLine } from './cart.service';
import { Order, OrderSlipResult, SalesReportRow, SalesStats } from '../models/order.model';

interface CompleteOrderInput {
  order_number?: number | null;
  items: { code: string; name: string; price: number; quantity: number }[];
  cash_received?: number | null;
}

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl;

  /** Customer: turn a cart into a numbered order slip. */
  createOrderSlip(lines: CartLine[]): Observable<OrderSlipResult> {
    const items = lines.map((line) => ({ code: line.product.code, quantity: line.quantity }));
    return this.http.post<OrderSlipResult>(`${this.base}/order-slips/`, { items });
  }

  /** Cashier POS: look up a scanned/typed order slip number. */
  lookupOrderSlip(orderNumber: number): Observable<Order> {
    return this.http.get<Order>(`${this.base}/order-slips/${orderNumber}/`);
  }

  /** Cashier POS: complete a scanned slip, or a walk-in sale with no slip. */
  completeOrder(input: CompleteOrderInput): Observable<Order> {
    return this.http.post<Order>(`${this.base}/orders/complete/`, input);
  }

  /** Manager/Admin: the full completed-order log. */
  getOrderLog(): Observable<Order[]> {
    return this.http.get<Order[]>(`${this.base}/orders/`);
  }

  /** Manager: daily/weekly/monthly aggregated revenue + order counts. */
  getSalesReport(period: 'daily' | 'weekly' | 'monthly'): Observable<SalesReportRow[]> {
    return this.http.get<SalesReportRow[]>(`${this.base}/orders/report/`, { params: { period } });
  }

  /** Admin dashboard charts. */
  getSalesStats(): Observable<SalesStats> {
    return this.http.get<SalesStats>(`${this.base}/orders/stats/`);
  }
}

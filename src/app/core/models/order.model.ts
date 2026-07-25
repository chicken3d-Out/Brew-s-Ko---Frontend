export type OrderStatus = 'PENDING' | 'COMPLETED' | 'VOIDED';

export interface OrderItem {
  code: string;
  name: string;
  price: number;
  quantity: number;
}

// Mirrors the backend's OrderSerializer JSON shape (snake_case).
export interface Order {
  id: number;
  order_number: number | null;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  cash_received: number | null;
  cashier_username: string | null;
  created_at: string;
  completed_at: string | null;
}

export interface OrderSlipResult extends Order {
  unmatched_codes: string[];
}

export interface SalesReportRow {
  period: string;
  orders: number;
  revenue: number;
}

export interface SalesStatsPoint {
  label: string;
  revenue: number;
}

export interface SalesStats {
  daily: SalesStatsPoint[];
  monthly: SalesStatsPoint[];
  yearly: SalesStatsPoint[];
  total_revenue: number;
  total_orders: number;
}

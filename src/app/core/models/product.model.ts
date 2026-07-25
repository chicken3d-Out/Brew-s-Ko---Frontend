// Categories are managed dynamically (Manager can add/rename/delete),
// so `category` is a plain string rather than a fixed union.
export type ProductCategory = string;

// Mirrors the backend's ProductSerializer JSON shape directly (snake_case)
// to avoid a mapping layer between the API and the frontend.
export interface Product {
  id: number;
  code: string; // short unique code — this is what gets encoded in order QR payloads
  name: string;
  description: string;
  category: ProductCategory;
  price: number;
  image: string | null;
  rating: number; // 0 - 5
  available: boolean;
  featured: boolean;
  popular: boolean;
  best_seller: boolean;
  stock: number;
}

export type EmployeeRole = 'ADMIN' | 'MANAGER' | 'CASHIER';

// Mirrors the backend's EmployeeSerializer JSON shape directly (snake_case)
// to avoid a mapping layer between the API and the frontend.
export interface EmployeeAccount {
  id: number;
  username: string;
  role: EmployeeRole;
  first_name: string;
  last_name: string;
  display_name: string;
  position: string;
  address: string;
  contact_number: string;
  photo: string | null;
  qr_token: string;
  is_active: boolean;
}

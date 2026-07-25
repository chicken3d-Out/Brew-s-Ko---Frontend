import { Routes } from '@angular/router';
import { roleGuard } from './core/guards/role.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./features/landing/landing').then((m) => m.Landing),
    title: "Brew's Ko | Fresh Coffee. Fresh Mood.",
  },
  {
    path: 'menu',
    loadComponent: () => import('./features/menu/menu').then((m) => m.Menu),
    title: "Menu | Brew's Ko",
  },
  {
    path: 'cart',
    loadComponent: () => import('./features/cart/cart').then((m) => m.Cart),
    title: "Your Cart | Brew's Ko",
  },
  {
    path: 'order-slip',
    loadComponent: () => import('./features/order-slip/order-slip').then((m) => m.OrderSlip),
    title: "Order Slip | Brew's Ko",
  },
  {
    path: 'cashier/pos',
    loadComponent: () => import('./features/cashier/pos/pos').then((m) => m.Pos),
    canActivate: [roleGuard(['CASHIER', 'ADMIN'])],
    title: "POS | Brew's Ko",
  },
  {
    path: 'admin',
    loadComponent: () =>
      import('./features/admin/dashboard/dashboard').then((m) => m.Dashboard),
    canActivate: [roleGuard(['ADMIN'])],
    title: "Admin | Brew's Ko",
  },
  {
    path: 'manager',
    loadComponent: () =>
      import('./features/manager/dashboard/dashboard').then((m) => m.Dashboard),
    canActivate: [roleGuard(['MANAGER', 'ADMIN'])],
    title: "Manager | Brew's Ko",
  },
  {
    path: 'profile',
    loadComponent: () => import('./features/profile/profile').then((m) => m.Profile),
    canActivate: [roleGuard(['CASHIER', 'MANAGER', 'ADMIN'])],
    title: "My Profile | Brew's Ko",
  },
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login/login').then((m) => m.Login),
    title: "Employee Login | Brew's Ko",
  },
  { path: '**', redirectTo: '' },
];

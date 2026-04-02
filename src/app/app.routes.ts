import { Routes } from '@angular/router';
import { adminGuard } from './guards/auth.guard';

export const routes: Routes = [
  // ── Tienda pública ──
  {
    path: '',
    loadComponent: () => import('./storefront.component').then(m => m.StorefrontComponent)
  },
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'register',
    loadComponent: () => import('./pages/register/register.component').then(m => m.RegisterComponent)
  },
  {
    path: 'cart',
    loadComponent: () => import('./pages/cart/cart.component').then(m => m.CartComponent)
  },

  // ── Área de administrador ──
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () => import('./admin-layout.component').then(m => m.AdminLayoutComponent),
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () => import('./pages/admin/dashboard/dashboard.component').then(m => m.DashboardComponent)
      },
      {
        path: 'inventory',
        loadComponent: () => import('./inventory.component').then(m => m.InventoryComponent)
      },
      {
        path: 'orders',
        loadComponent: () => import('./pages/admin/orders-admin/orders-admin.component').then(m => m.OrdersAdminComponent)
      },
      {
        path: 'alerts',
        loadComponent: () => import('./pages/admin/alerts/alerts.component').then(m => m.AlertsComponent)
      },
      {
        path: 'analytics',
        loadComponent: () => import('./pages/admin/analytics/analytics.component').then(m => m.AnalyticsComponent)
      },
      {
        path: 'comments',
        loadComponent: () => import('./pages/admin/comments/comments.component').then(m => m.CommentsAdminComponent)
      },
      {
        path: 'staff',
        loadComponent: () => import('./staff.component').then(m => m.StaffComponent)
      },
    ]
  },

  // ── 404 ──
  { path: '**', redirectTo: '' }
];

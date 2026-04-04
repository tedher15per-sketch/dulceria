import { environment } from '../../../../environments/environment';
import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService } from '../../../services/auth.service';

interface DashboardData {
  visits: { total: number; today: number; week: number; daily: { date: string; visits: number }[] };
  products: { total: number; lowStock: number; topViewed: { name: string; views: number; price: number; stock: number }[] };
  orders: { pending: number; ready: number; delivered: number; today_sales: number; month_sales: number; today_orders: number; recent: { id: number; customer_name: string; total: number; status: string; created_at: string }[] };
  users: { total: number };
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, MatIconModule],
  template: `
    <div>
      <!-- Header -->
      <header class="mb-8">
        <h1 class="font-headline text-primary text-[3.5rem]">Dashboard 📊</h1>
        <p class="text-on-surface-variant text-[1.5rem]">Resumen de La Casa de los Dulces</p>
      </header>

      @if (loading()) {
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          @for (n of [1,2,3,4]; track n) {
            <div class="h-32 bg-surface-container rounded-2xl animate-pulse"></div>
          }
        </div>
      } @else {
        <!-- KPIs -->
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          @for (kpi of kpis(); track kpi.label) {
            <div class="bg-white rounded-2xl p-6 shadow-md hover:shadow-lg transition-shadow">
              <div class="flex items-center justify-between mb-3">
                <span class="text-[3rem]">{{ kpi.icon }}</span>
                <span [class]="kpi.tagClass" class="text-[1.1rem] font-bold px-3 py-1 rounded-full">
                  {{ kpi.tag }}
                </span>
              </div>
              <p class="text-on-surface-variant text-[1.2rem] font-bold uppercase tracking-wide">{{ kpi.label }}</p>
              <p class="font-headline text-primary text-[3.5rem] leading-tight">{{ kpi.value }}</p>
            </div>
          }
        </div>

        <!-- Fila 2: Pedidos pendientes + Top productos -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">

          <!-- Últimos pedidos -->
          <div class="bg-white rounded-2xl p-6 shadow-md">
            <div class="flex justify-between items-center mb-5">
              <h2 class="font-headline text-primary text-[2.2rem]">Últimos Pedidos</h2>
              <a routerLink="/admin/orders"
                class="text-primary text-[1.3rem] font-bold hover:underline flex items-center gap-1">
                Ver todos <mat-icon class="text-[1.8rem]">arrow_forward</mat-icon>
              </a>
            </div>
            <div class="space-y-3">
              @for (order of data()?.orders?.recent || []; track order.id) {
                <div class="flex items-center justify-between p-3 bg-surface-container-low rounded-xl">
                  <div>
                    <p class="font-bold text-[1.4rem]">#{{ order.id }} — {{ order.customer_name }}</p>
                    <p class="text-on-surface-variant text-[1.2rem]">{{ order.created_at | date:'dd/MM HH:mm' }}</p>
                  </div>
                  <div class="text-right">
                    <p class="font-black text-primary text-[1.5rem]">{{ (+order.total).toFixed(2) }}</p>
                    <span [class]="getStatusClass(order.status)"
                      class="text-[1.1rem] font-bold px-3 py-1 rounded-full">{{ getStatusLabel(order.status) }}</span>
                  </div>
                </div>
              }
              @if (!data()?.orders?.recent?.length) {
                <p class="text-center text-on-surface-variant text-[1.4rem] py-4">Sin pedidos aún</p>
              }
            </div>
          </div>

          <!-- Top productos vistos -->
          <div class="bg-white rounded-2xl p-6 shadow-md">
            <h2 class="font-headline text-primary text-[2.2rem] mb-5">🔥 Productos Populares</h2>
            <div class="space-y-3">
              @for (p of data()?.products?.topViewed || []; track p.name) {
                <div class="flex items-center justify-between p-3 bg-surface-container-low rounded-xl">
                  <div class="flex items-center gap-3">
                    <div class="w-12 h-12 candy-gradient-soft rounded-xl flex items-center justify-center text-[2rem]">🍬</div>
                    <div>
                      <p class="font-bold text-[1.4rem]">{{ p.name }}</p>
                      <p class="text-on-surface-variant text-[1.2rem]">{{ p.views }} visitas</p>
                    </div>
                  </div>
                  <div class="text-right">
                    <p class="text-primary font-black text-[1.5rem]">{{ (+p.price).toFixed(2) }}</p>
                    <p class="text-on-surface-variant text-[1.2rem]">{{ p.stock }} en stock</p>
                  </div>
                </div>
              }
            </div>
          </div>
        </div>

        <!-- Alertas de stock bajo -->
        @if (data()?.products?.lowStock) {
          <div class="bg-secondary-container rounded-2xl p-5 flex items-center gap-4 border-2 border-secondary/30">
            <mat-icon class="text-[3rem] text-secondary">warning</mat-icon>
            <div class="flex-1">
              <p class="font-black text-[1.6rem] text-on-secondary-container">
                ⚠️ {{ data()?.products?.lowStock }} producto(s) con stock bajo
              </p>
              <p class="text-on-surface-variant text-[1.3rem]">Revisa el inventario y realiza los pedidos necesarios</p>
            </div>
            <a routerLink="/admin/inventory"
              class="bg-secondary text-white px-5 py-3 rounded-xl font-bold text-[1.3rem] hover:opacity-90 transition-opacity whitespace-nowrap">
              Ver inventario
            </a>
          </div>
        }
      }
    </div>
  `
})
export class DashboardComponent implements OnInit {
  loading = signal(true);
  data = signal<DashboardData | null>(null);
  kpis = signal<any[]>([]);

  constructor(private http: HttpClient, private auth: AuthService) {}

  ngOnInit() {
    this.http.get<DashboardData>(`${environment.apiUrl}/analytics/summary`, {
      headers: new HttpHeaders(this.auth.getAuthHeaders())
    }).subscribe({
      next: (d) => {
        this.data.set(d);
        this.kpis.set([
          { icon: '👁️', label: 'Visitas Hoy', value: d.visits.today, tag: `+${d.visits.week} esta sem.`, tagClass: 'bg-tertiary-container text-on-tertiary-container' },
          { icon: '🛍️', label: 'Pedidos Pendientes', value: d.orders.pending, tag: `${d.orders.today_orders} hoy`, tagClass: 'bg-secondary-container text-on-secondary-container' },
          { icon: '💰', label: 'Ventas del Mes', value: `$${(+d.orders.month_sales).toFixed(0)}`, tag: `$${(+d.orders.today_sales).toFixed(0)} hoy`, tagClass: 'bg-primary-container text-on-primary-container' },
          { icon: '👥', label: 'Clientes', value: d.users.total, tag: `${d.products.total} productos`, tagClass: 'bg-surface-container text-on-surface' },
        ]);
        this.loading.set(false);
      },
      error: () => {
        // Si el backend no está disponible, usar datos mock
        this.kpis.set([
          { icon: '👁️', label: 'Visitas Hoy', value: 0, tag: 'Sin datos', tagClass: 'bg-surface-container text-on-surface' },
          { icon: '🛍️', label: 'Pedidos Pendientes', value: 0, tag: '0 hoy', tagClass: 'bg-secondary-container text-on-secondary-container' },
          { icon: '💰', label: 'Ventas del Mes', value: '$0', tag: '$0 hoy', tagClass: 'bg-primary-container text-on-primary-container' },
          { icon: '👥', label: 'Clientes', value: 0, tag: '0 productos', tagClass: 'bg-surface-container text-on-surface' },
        ]);
        this.loading.set(false);
      }
    });
  }

  getStatusClass(status: string): string {
    const map: Record<string, string> = {
      pending: 'bg-secondary-container text-on-secondary-container',
      ready: 'bg-tertiary-container text-on-tertiary-container',
      delivered: 'bg-surface-container text-on-surface-variant',
      cancelled: 'bg-error-container text-on-error-container',
    };
    return map[status] || 'bg-surface-container text-on-surface';
  }

  getStatusLabel(status: string): string {
    const map: Record<string, string> = {
      pending: '⏳ Pendiente',
      ready: '✅ Listo',
      delivered: '🏪 Entregado',
      cancelled: '❌ Cancelado',
    };
    return map[status] || status;
  }
}

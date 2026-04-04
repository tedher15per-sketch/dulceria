import { environment } from '../../../../environments/environment';
import { Component, OnInit, signal, computed } from '@angular/core';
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
    <div class="h-full flex flex-col">
      <!-- Header -->
      <header class="mb-8 flex justify-between items-end">
        <div>
          <h1 class="font-headline text-primary text-[3.5rem] drop-shadow-sm">Dashboard 📊</h1>
          <p class="text-on-surface-variant text-[1.5rem]">Métricas en tiempo real de La Casa de los Dulces</p>
        </div>
        <div class="hidden md:flex items-center gap-3 bg-surface-container-low px-4 py-2 rounded-full border border-primary/20 shadow-sm">
           <mat-icon class="text-secondary text-[2rem]">bolt</mat-icon>
           <span class="text-[1.3rem] font-bold text-on-surface">Sistema Operativo</span>
        </div>
      </header>

      @if (loading()) {
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          @for (n of [1,2,3,4]; track n) {
            <div class="h-32 bg-surface-container-high rounded-3xl animate-pulse"></div>
          }
        </div>
      } @else {
        <!-- KPIs Premium -->
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          @for (kpi of kpis(); track kpi.label) {
            <div class="bg-white rounded-[2rem] p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-surface-container-high hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-all transform hover:-translate-y-1">
              <div class="flex items-center justify-between mb-4">
                <div class="w-14 h-14 rounded-full flex items-center justify-center text-[2.5rem] shadow-sm" [class]="kpi.bgClass">
                   {{ kpi.icon }}
                </div>
                <span [class]="kpi.tagClass" class="text-[1.1rem] font-bold px-3 py-1 rounded-full border">
                  {{ kpi.tag }}
                </span>
              </div>
              <p class="text-on-surface-variant text-[1.3rem] font-bold uppercase tracking-wider mb-1">{{ kpi.label }}</p>
              <p class="font-headline text-primary text-[3.5rem] leading-none drop-shadow-sm">{{ kpi.value }}</p>
            </div>
          }
        </div>

        <div class="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-6">
          
          <!-- Columna Izquierda (Gráficos y Alertas) -->
          <div class="xl:col-span-2 flex flex-col gap-6">
            
            <!-- Gráfico de Visitas -->
            <div class="bg-white rounded-[2rem] p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-surface-container-high border-t-4 border-t-primary">
               <div class="flex justify-between items-center mb-6">
                 <div>
                   <h2 class="font-headline text-primary text-[2.2rem]">Tráfico de los últimos 30 días</h2>
                   <p class="text-on-surface-variant text-[1.3rem]">Visitas a tu tienda en línea</p>
                 </div>
                 <div class="text-right">
                   <p class="font-black text-[2.5rem] text-tertiary leading-none">{{ data()?.visits?.today }}</p>
                   <p class="text-[1.2rem] text-tertiary font-bold uppercase">Hoy</p>
                 </div>
               </div>
               
               <!-- Gráfico de Barras Puro CSS -->
               <div class="h-48 flex items-end gap-2 mt-4 px-2">
                 @for (day of data()?.visits?.daily || []; track day.date) {
                    <div class="flex-1 flex flex-col justify-end group relative h-full">
                       <!-- Tooltip -->
                       <div class="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 bg-on-surface text-surface text-[1rem] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-10">
                         {{ day.date | date:'MMM d' }}: {{ day.visits }}
                       </div>
                       <!-- Barra -->
                       <div class="w-full bg-tertiary rounded-t-md hover:bg-tertiary-container transition-colors shadow-sm"
                            [style.height.%]="(day.visits / maxDailyVisits()) * 100"
                            [style.min-height.px]="2">
                       </div>
                    </div>
                 }
                 @if (!data()?.visits?.daily?.length) {
                    <div class="w-full h-full flex items-center justify-center text-on-surface-variant text-[1.4rem]">
                      No hay datos suficientes para graficar
                    </div>
                 }
               </div>
            </div>

            <!-- Panel de Estado del Sistema -->
            <div class="bg-gradient-to-r from-primary-container/40 to-tertiary-container/40 rounded-[2rem] p-6 border border-white/50 shadow-sm flex flex-col sm:flex-row gap-6 items-center">
               <div class="bg-white p-4 rounded-2xl shadow-md rotate-[-3deg]">
                 <img src="/assets/logo.jpg" onerror="this.src='/assets/logo.jpg'" alt="Logo" class="w-20 h-20 rounded-full border-4 border-primary/20 object-cover">
               </div>
               <div class="flex-1">
                 <h3 class="font-headline text-primary text-[2.2rem]">El Motor de la Dulcería 🍬</h3>
                 <p class="text-on-surface-variant text-[1.4rem] max-w-2xl mb-4">Tu negocio está protegido por el servidor de la nube. Puedes revisar el estado de tus secretarias automáticas a continuación:</p>
                 <div class="flex flex-wrap gap-4">
                   <div class="bg-white rounded-xl px-4 py-2 flex items-center gap-2 shadow-sm border border-surface-container">
                     <span class="text-[1.8rem]">{{ alerts()?.whatsapp_enabled ? '🟢' : '🔴' }}</span>
                     <span class="font-bold text-[1.3rem] text-on-surface">Asistente WhatsApp</span>
                   </div>
                   <div class="bg-white rounded-xl px-4 py-2 flex items-center gap-2 shadow-sm border border-surface-container">
                     <span class="text-[1.8rem]">{{ alerts()?.email_enabled ? '🟢' : '🔴' }}</span>
                     <span class="font-bold text-[1.3rem] text-on-surface">Notificador Correo</span>
                   </div>
                 </div>
               </div>
               <a routerLink="/admin/alerts" class="bg-primary text-white rounded-full p-4 hover:shadow-lg transition-transform hover:scale-105">
                 <mat-icon class="text-[2.5rem]">settings</mat-icon>
               </a>
            </div>

          </div>

          <!-- Columna Derecha (Top Productos y Pedidos) -->
          <div class="flex flex-col gap-6">
            
            <div class="bg-white rounded-[2rem] p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-surface-container-high h-full flex flex-col">
              <h2 class="font-headline text-primary text-[2.2rem] mb-5">🔥 Top Dulces</h2>
              <div class="space-y-4 flex-1">
                @for (p of data()?.products?.topViewed || []; track p.name) {
                  <div class="flex items-center justify-between p-3 bg-surface-container-low rounded-xl hover:bg-surface-container transition-colors border border-surface-container/50">
                    <div class="flex items-center gap-3">
                      <div class="w-12 h-12 candy-gradient rounded-xl flex items-center justify-center text-[2rem] shadow-sm">🍭</div>
                      <div>
                        <p class="font-bold text-[1.3rem] leading-tight line-clamp-1">{{ p.name }}</p>
                        <p class="text-on-surface-variant text-[1.1rem]">{{ p.views }} visitas</p>
                      </div>
                    </div>
                    <div class="text-right">
                      <p class="text-primary font-black text-[1.4rem]">$ {{ (+p.price).toFixed(2) }}</p>
                      <p class="text-on-surface-variant text-[1.1rem]">Stock: {{ p.stock }}</p>
                    </div>
                  </div>
                }
              </div>
            </div>

          </div>
        </div>

        <!-- Alertas y Pedidos Recientes -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 pb-10">
          
          <div class="bg-white rounded-[2rem] p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-surface-container-high">
            <div class="flex justify-between items-center mb-5">
              <h2 class="font-headline text-primary text-[2.2rem]">Últimos Pedidos</h2>
              <a routerLink="/admin/orders" class="text-secondary text-[1.3rem] font-bold hover:underline flex items-center gap-1 bg-secondary/10 px-3 py-1 rounded-full">
                Ver todos <mat-icon class="text-[1.5rem]">arrow_forward</mat-icon>
              </a>
            </div>
            <div class="space-y-3">
              @for (order of data()?.orders?.recent || []; track order.id) {
                <div class="flex items-center justify-between p-4 bg-surface-container-low rounded-xl border-l-4 border-l-primary hover:shadow-md transition-shadow">
                  <div>
                    <p class="font-bold text-[1.4rem] text-on-surface">#{{ order.id }} — {{ order.customer_name }}</p>
                    <p class="text-on-surface-variant text-[1.2rem]">{{ order.created_at | date:'dd/MM HH:mm' }}</p>
                  </div>
                  <div class="text-right flex flex-col items-end gap-1">
                    <p class="font-black text-primary text-[1.5rem]">$ {{ (+order.total).toFixed(2) }}</p>
                    <span [class]="getStatusClass(order.status)" class="text-[1rem] font-bold px-3 py-0.5 rounded-full border">{{ getStatusLabel(order.status) }}</span>
                  </div>
                </div>
              }
              @if (!data()?.orders?.recent?.length) {
                <div class="text-center bg-surface-container-low p-6 rounded-xl border border-dashed border-primary/30 text-on-surface-variant text-[1.4rem]">Sin pedidos facturados aún.</div>
              }
            </div>
          </div>

          <div class="flex flex-col justify-between gap-6">
            @if (data()?.products?.lowStock) {
              <div class="bg-gradient-to-r from-error/10 to-error/5 rounded-[2rem] p-6 flex items-start gap-4 border border-error/30 shadow-sm relative overflow-hidden">
                <!-- Decoración -->
                <div class="absolute -right-4 -top-4 w-24 h-24 bg-error/10 rounded-full blur-xl pointer-events-none"></div>
                <mat-icon class="text-[3.5rem] text-error mt-1 relative z-10 animate-pulse">warning</mat-icon>
                <div class="flex-1 relative z-10">
                  <p class="font-black text-[1.8rem] text-error mb-1">
                    Atención: {{ data()?.products?.lowStock }} producto(s) en rojo
                  </p>
                  <p class="text-on-surface-variant text-[1.4rem] mb-4">Hay mercancia a punto de agotarse. Ingresa al inventario para hacer resurtido.</p>
                  <a routerLink="/admin/inventory" class="inline-block bg-error text-white px-5 py-2.5 rounded-full font-bold text-[1.3rem] hover:opacity-90 shadow-md">
                    Abastecer Inventario
                  </a>
                </div>
              </div>
            } @else {
              <div class="bg-secondary-container/30 rounded-[2rem] p-6 flex items-center justify-center border border-secondary/20 shadow-sm h-full">
                 <div class="text-center">
                   <span class="text-[4rem]">📦</span>
                   <p class="font-bold text-[1.6rem] text-on-surface mt-2">Inventario Sano</p>
                   <p class="text-on-surface-variant text-[1.3rem]">Ningún producto está bajo en stock</p>
                 </div>
              </div>
            }
          </div>

        </div>

      }
    </div>
  `
})
export class DashboardComponent implements OnInit {
  loading = signal(true);
  data = signal<DashboardData | null>(null);
  alerts = signal<any>(null);
  kpis = signal<any[]>([]);

  // Computed signal to calculate max daily visits for the chart
  maxDailyVisits = computed(() => {
    const daily = this.data()?.visits?.daily || [];
    if (!daily.length) return 1;
    const max = Math.max(...daily.map(d => +d.visits));
    return max > 0 ? max : 1;
  });

  constructor(private http: HttpClient, private auth: AuthService) {}

  ngOnInit() {
    this.fetchData();
  }

  fetchData() {
    const headers = new HttpHeaders(this.auth.getAuthHeaders());
    
    // Fetch Summary
    this.http.get<DashboardData>(`${environment.apiUrl}/analytics/summary`, { headers }).subscribe({
      next: (d) => {
        this.data.set(d);
        this.kpis.set([
           { icon: '💰', bgClass: 'bg-primary/10 text-primary', label: 'Ventas Mensuales', value: `$${(+d.orders.month_sales).toFixed(0)}`, tag: `+$${(+d.orders.today_sales).toFixed(0)} hoy`, tagClass: 'border-primary/20 text-primary bg-primary/5' },
           { icon: '🛍️', bgClass: 'bg-secondary/10 text-secondary', label: 'Pedidos a Entregar', value: d.orders.pending, tag: `${d.orders.today_orders} hoy`, tagClass: 'border-secondary/20 text-secondary bg-secondary/5' },
           { icon: '👁️', bgClass: 'bg-tertiary/10 text-tertiary', label: 'Visitas Globales', value: d.visits.total, tag: `+${d.visits.today} hoy`, tagClass: 'border-tertiary/20 text-tertiary bg-tertiary/5' },
           { icon: '👥', bgClass: 'bg-surface-container-highest text-on-surface', label: 'Clientes Web', value: d.users.total, tag: `${d.products.total} productos`, tagClass: 'border-outline/20 text-on-surface bg-surface-container' },
        ]);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      }
    });

    // Fetch Alerts Status
    this.http.get<any>(`${environment.apiUrl}/analytics/alerts-config`, { headers }).subscribe({
      next: (a) => this.alerts.set(a),
      error: () => console.warn('No se pudo cargar la configuración de alertas')
    });
  }

  getStatusClass(status: string): string {
    const map: Record<string, string> = {
      pending: 'bg-secondary/10 text-secondary border-secondary/20',
      ready: 'bg-tertiary/10 text-tertiary border-tertiary/20',
      delivered: 'bg-surface-container text-on-surface border-outline/20',
      cancelled: 'bg-error/10 text-error border-error/20',
    };
    return map[status] || 'bg-surface-container text-on-surface border-outline/20';
  }

  getStatusLabel(status: string): string {
    const map: Record<string, string> = {
      pending: '⏳ Preparando',
      ready: '✅ Listo (Pasar por él)',
      delivered: '🏪 Entregado',
      cancelled: '❌ Cancelado',
    };
    return map[status] || status;
  }
}

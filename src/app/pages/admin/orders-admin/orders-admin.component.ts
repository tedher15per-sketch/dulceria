import { environment } from '../../../../environments/environment';
import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService } from '../../../services/auth.service';
import { CandyService, Product } from '../../../services/candy.service';

@Component({
  selector: 'app-orders-admin',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div>
      <header class="flex justify-between items-end mb-8">
        <div>
          <h1 class="font-headline text-primary text-[3.5rem]">Pedidos 🛍️</h1>
          <p class="text-on-surface-variant text-[1.5rem]">Gestiona los pedidos para recoger en tienda</p>
        </div>
        <div class="flex gap-3">
          @for (opt of statusOptions; track opt.value) {
            <button (click)="filterStatus.set(opt.value); loadOrders()"
              [class.bg-primary]="filterStatus() === opt.value"
              [class.text-white]="filterStatus() === opt.value"
              [class.bg-white]="filterStatus() !== opt.value"
              class="px-4 py-2 rounded-full text-[1.3rem] font-bold shadow-sm hover:scale-105 transition-all">
              {{ opt.label }}
            </button>
          }
        </div>
      </header>

      @if (loading()) {
        <div class="space-y-4">
          @for (n of [1,2,3]; track n) {
            <div class="h-24 bg-surface-container rounded-2xl animate-pulse"></div>
          }
        </div>
      } @else {
        <div class="space-y-4">
          @for (order of orders(); track order.id) {
            <div class="bg-white rounded-2xl p-6 shadow-md hover:shadow-lg transition-shadow">
              <div class="flex items-start justify-between gap-4">
                <div class="flex-1">
                  <div class="flex items-center gap-3 mb-2">
                    <span class="font-headline text-primary text-[2rem]">#{{ order.id }}</span>
                    <span [class]="getStatusClass(order.status)"
                      class="text-[1.2rem] font-bold px-3 py-1 rounded-full">{{ getStatusLabel(order.status) }}</span>
                  </div>
                  <p class="font-bold text-[1.5rem] text-on-surface">👤 {{ order.customer_name }}</p>
                  @if (order.customer_phone) {
                    <p class="text-on-surface-variant text-[1.3rem]">📱 {{ order.customer_phone }}</p>
                  }
                  @if (order.pickup_time) {
                    <p class="text-on-surface-variant text-[1.3rem]">📅 Recogida: {{ order.pickup_time | date:'dd/MM/yyyy HH:mm' }}</p>
                  }
                  @if (order.notes) {
                    <p class="text-on-surface-variant text-[1.3rem] italic">📝 {{ order.notes }}</p>
                  }
                  <!-- Items -->
                  <div class="mt-3 flex flex-wrap gap-2">
                    @for (item of (order.items || []); track item.product_name) {
                      @if (item.product_name) {
                        <span class="bg-primary-container text-on-primary-container px-3 py-1 rounded-full text-[1.2rem]">
                          {{ item.product_name }} x{{ item.quantity }}
                        </span>
                      }
                    }
                  </div>
                </div>

                <div class="text-right shrink-0">
                  <p class="font-black text-primary text-[2.5rem]">{{ (+order.total).toFixed(2) }}</p>
                  <p class="text-on-surface-variant text-[1.2rem]">{{ order.created_at | date:'dd/MM HH:mm' }}</p>

                  <!-- Cambiar estado -->
                  <div class="mt-3 flex flex-col gap-2">
                    @for (opt of nextStatusOpts(order.status); track opt.value) {
                      <button (click)="changeStatus(order.id, opt.value)"
                        class="px-4 py-2 rounded-xl text-[1.2rem] font-bold transition-all hover:scale-105 shadow-sm"
                        [class]="opt.class">
                        {{ opt.label }}
                      </button>
                    }
                  </div>
                </div>
              </div>
            </div>
          }

          @if (!orders().length) {
            <div class="text-center py-16">
              <div class="text-[6rem]">📭</div>
              <p class="text-on-surface-variant text-[1.8rem] font-bold mt-4">No hay pedidos {{ filterStatus() ? 'con este estado' : '' }}</p>
            </div>
          }
        </div>
      }
    </div>
  `
})
export class OrdersAdminComponent implements OnInit {
  orders = signal<any[]>([]);
  loading = signal(true);
  filterStatus = signal('');

  statusOptions = [
    { value: '', label: 'Todos' },
    { value: 'pending', label: '⏳ Pendientes' },
    { value: 'ready', label: '✅ Listos' },
    { value: 'delivered', label: '🏪 Entregados' },
  ];

  constructor(private http: HttpClient, private auth: AuthService) {}

  ngOnInit() { this.loadOrders(); }

  loadOrders() {
    this.loading.set(true);
    const status = this.filterStatus() ? `?status=${this.filterStatus()}` : '';
    this.http.get<any[]>(`${environment.apiUrl}/orders${status}`, {
      headers: new HttpHeaders(this.auth.getAuthHeaders())
    }).subscribe({
      next: d => { this.orders.set(d); this.loading.set(false); },
      error: () => { this.orders.set([]); this.loading.set(false); }
    });
  }

  changeStatus(id: number, status: string) {
    this.http.patch(`${environment.apiUrl}/orders/${id}/status`, { status }, {
      headers: new HttpHeaders(this.auth.getAuthHeaders())
    }).subscribe({ next: () => this.loadOrders(), error: () => {} });
  }

  getStatusClass(status: string): string {
    const m: Record<string, string> = {
      pending: 'bg-secondary-container text-on-secondary-container',
      ready: 'bg-tertiary-container text-on-tertiary-container',
      delivered: 'bg-surface-container text-on-surface-variant',
      cancelled: 'bg-error-container text-on-error-container',
    };
    return m[status] || 'bg-surface-container text-on-surface';
  }

  getStatusLabel(status: string): string {
    const m: Record<string, string> = { pending: '⏳ Pendiente', ready: '✅ Listo', delivered: '🏪 Entregado', cancelled: '❌ Cancelado' };
    return m[status] || status;
  }

  nextStatusOpts(status: string) {
    if (status === 'pending') return [
      { value: 'ready', label: '✅ Marcar Listo', class: 'bg-tertiary-container text-on-tertiary-container' },
      { value: 'cancelled', label: '❌ Cancelar', class: 'bg-error-container text-on-error-container' },
    ];
    if (status === 'ready') return [
      { value: 'delivered', label: '🏪 Entregado', class: 'bg-surface-container text-on-surface' },
    ];
    return [];
  }
}

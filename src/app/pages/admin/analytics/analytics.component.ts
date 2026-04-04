import { environment } from '../../../../environments/environment';
import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-analytics',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  template: `
    <div>
      <header class="mb-8">
        <h1 class="font-headline text-primary text-[3.5rem]">Analíticas 📈</h1>
        <p class="text-on-surface-variant text-[1.5rem]">Estadísticas de visitas y productos</p>
      </header>

      @if (loading()) {
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          @for (n of [1,2,3]; track n) {
            <div class="h-32 bg-surface-container rounded-2xl animate-pulse"></div>
          }
        </div>
      } @else {
        <!-- KPIs de visitas -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          @for (kpi of visitKpis(); track kpi.label) {
            <div class="bg-white rounded-2xl p-6 shadow-md text-center">
              <p class="text-[4rem] mb-2">{{ kpi.icon }}</p>
              <p class="font-headline text-primary text-[4rem]">{{ kpi.value }}</p>
              <p class="text-on-surface-variant text-[1.4rem] font-bold">{{ kpi.label }}</p>
            </div>
          }
        </div>

        <!-- Páginas más visitadas -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div class="bg-white rounded-2xl p-6 shadow-md">
            <h2 class="font-headline text-primary text-[2.2rem] mb-5">🔥 Páginas Populares</h2>
            <div class="space-y-3">
              @for (page of data()?.visits?.topPages || []; track page.page) {
                <div class="flex items-center gap-3">
                  <div class="flex-1">
                    <div class="flex justify-between mb-1">
                      <span class="font-bold text-[1.4rem]">{{ page.page }}</span>
                      <span class="text-primary font-black text-[1.4rem]">{{ page.visits }}</span>
                    </div>
                    <div class="w-full bg-surface-container rounded-full h-2">
                      <div class="candy-gradient h-2 rounded-full transition-all duration-500"
                        [style.width.%]="getBarWidth(page.visits)"></div>
                    </div>
                  </div>
                </div>
              }
              @if (!data()?.visits?.topPages?.length) {
                <p class="text-on-surface-variant text-[1.4rem] text-center py-6">Sin datos de visitas aún</p>
              }
            </div>
          </div>

          <!-- Productos más vistos -->
          <div class="bg-white rounded-2xl p-6 shadow-md">
            <h2 class="font-headline text-primary text-[2.2rem] mb-5">👁️ Productos Vistos</h2>
            <div class="space-y-3">
              @for (p of data()?.products?.topViewed || []; track p.name) {
                <div class="flex items-center justify-between p-3 bg-surface-container-low rounded-xl">
                  <div class="flex items-center gap-3">
                    <div class="w-10 h-10 candy-gradient rounded-full flex items-center justify-center text-white text-[1.6rem]">🍬</div>
                    <span class="font-bold text-[1.4rem]">{{ p.name }}</span>
                  </div>
                  <div class="text-right">
                    <p class="font-black text-primary text-[1.6rem]">{{ p.views }} 👁️</p>
                    <p class="text-on-surface-variant text-[1.2rem]">{{ p.stock }} en stock</p>
                  </div>
                </div>
              }
              @if (!data()?.products?.topViewed?.length) {
                <p class="text-on-surface-variant text-[1.4rem] text-center py-6">Sin datos de productos aún</p>
              }
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class AnalyticsComponent implements OnInit {
  loading = signal(true);
  data = signal<any>(null);
  visitKpis = signal<any[]>([]);

  constructor(private http: HttpClient, private auth: AuthService) {}

  ngOnInit() {
    this.http.get<any>(`${environment.apiUrl}/analytics/summary`, {
      headers: new HttpHeaders(this.auth.getAuthHeaders())
    }).subscribe({
      next: d => {
        this.data.set(d);
        this.visitKpis.set([
          { icon: '👁️', label: 'Visitas Totales', value: d.visits.total },
          { icon: '📅', label: 'Visitas Hoy', value: d.visits.today },
          { icon: '📊', label: 'Esta Semana', value: d.visits.week },
        ]);
        this.loading.set(false);
      },
      error: () => {
        this.visitKpis.set([
          { icon: '👁️', label: 'Visitas Totales', value: 0 },
          { icon: '📅', label: 'Visitas Hoy', value: 0 },
          { icon: '📊', label: 'Esta Semana', value: 0 },
        ]);
        this.loading.set(false);
      }
    });
  }

  maxVisits(): number {
    const pages = this.data()?.visits?.topPages || [];
    return Math.max(...pages.map((p: any) => +p.visits), 1);
  }

  getBarWidth(visits: number): number {
    return Math.round((visits / this.maxVisits()) * 100);
  }
}

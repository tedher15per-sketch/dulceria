import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from './services/auth.service';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex min-h-screen bg-surface text-on-surface">

      <!-- ── Sidebar ── -->
      <aside class="w-64 fixed left-0 top-0 h-screen flex flex-col z-40 border-r border-primary-container/20"
             style="background: linear-gradient(180deg, #fff0f7 0%, #fff8fb 100%);">

        <!-- Logo del admin -->
        <div class="px-6 py-5 border-b border-primary-container/20">
          <div class="flex items-center gap-3">
            <img src="/assets/logo.jpg" onerror="this.src='/assets/logo.jpg'" alt="Logo" class="w-12 h-12 rounded-full border-2 border-primary/20 shadow-sm object-cover">
            <div>
              <p class="font-headline text-primary text-[1.6rem] leading-tight">La Casa</p>
              <p class="font-headline text-primary text-[1.6rem] leading-tight">de los Dulces</p>
              <p class="text-[1.1rem] text-on-surface-variant font-bold">Panel Admin</p>
            </div>
          </div>
        </div>

        <!-- Navegación -->
        <nav class="flex-1 py-4 overflow-y-auto">
          @for (item of navItems; track item.path) {
            <a
              [routerLink]="'/admin/' + item.path"
              routerLinkActive="bg-primary text-white shadow-sm"
              [routerLinkActiveOptions]="{ exact: item.path === 'dashboard' }"
              class="flex items-center gap-3 mx-3 px-4 py-3 rounded-xl mb-1 font-bold text-[1.3rem]
                     text-on-surface-variant hover:bg-primary-container hover:text-primary transition-all">
              <mat-icon class="text-[2.2rem]">{{ item.icon }}</mat-icon>
              {{ item.label }}
            </a>
          }
        </nav>

        <!-- Usuario + logout -->
        <div class="px-4 py-4 border-t border-primary-container/20">
          <div class="flex items-center gap-3 px-3 py-3 bg-primary-container rounded-xl">
            <div class="w-10 h-10 rounded-full candy-gradient flex items-center justify-center text-white font-black text-[1.6rem]">
              {{ auth.user()?.name?.[0]?.toUpperCase() || 'A' }}
            </div>
            <div class="flex-1 min-w-0">
              <p class="font-bold text-[1.3rem] text-on-primary-container truncate">{{ auth.user()?.name }}</p>
              <p class="text-[1.1rem] text-on-surface-variant">Administrador</p>
            </div>
            <button (click)="auth.logout()" class="text-error hover:scale-110 transition-transform" title="Cerrar sesión">
              <mat-icon>logout</mat-icon>
            </button>
          </div>
          <a routerLink="/" class="flex items-center gap-2 text-on-surface-variant text-[1.2rem] mt-3 hover:text-primary transition-colors px-3">
            <mat-icon class="text-[1.8rem]">storefront</mat-icon> Ver tienda
          </a>
        </div>
      </aside>

      <!-- ── Contenido principal ── -->
      <main class="ml-64 flex-1 flex flex-col min-h-screen">
        <div class="flex-1 p-8">
          <router-outlet></router-outlet>
        </div>
      </main>
    </div>
  `
})
export class AdminLayoutComponent {
  auth = inject(AuthService);

  navItems = [
    { path: 'dashboard',  icon: 'dashboard',             label: 'Dashboard'    },
    { path: 'inventory',  icon: 'inventory_2',            label: 'Inventario'   },
    { path: 'orders',     icon: 'receipt_long',           label: 'Pedidos'      },
    { path: 'alerts',     icon: 'notification_important', label: 'Alertas'      },
    { path: 'analytics',  icon: 'bar_chart',              label: 'Analíticas'   },
    { path: 'comments',   icon: 'rate_review',            label: 'Comentarios'  },
    { path: 'staff',      icon: 'group',                  label: 'Personal'     },
  ];
}

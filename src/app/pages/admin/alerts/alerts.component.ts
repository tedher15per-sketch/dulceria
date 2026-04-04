import { environment } from '../../../../environments/environment';
import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-alerts',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="max-w-2xl">
      <header class="mb-8">
        <h1 class="font-headline text-primary text-[3.5rem]">Alertas 🔔</h1>
        <p class="text-on-surface-variant text-[1.5rem]">Configura las notificaciones de inventario bajo</p>
      </header>

      @if (saved()) {
        <div class="bg-tertiary-container text-on-tertiary-container rounded-xl p-4 mb-6 flex items-center gap-3 animate-slide-up">
          <mat-icon>check_circle</mat-icon>
          <span class="font-bold text-[1.4rem]">¡Configuración guardada correctamente!</span>
        </div>
      }

      <div class="space-y-6">

        <!-- WhatsApp -->
        <div class="bg-white rounded-2xl p-6 shadow-md">
          <div class="flex items-center justify-between mb-5">
            <div class="flex items-center gap-3">
              <div class="w-12 h-12 bg-[#25D366] rounded-xl flex items-center justify-center">
                <mat-icon class="text-white text-[2.4rem]">chat</mat-icon>
              </div>
              <div>
                <h2 class="font-bold text-[1.8rem] text-on-surface">WhatsApp</h2>
                <p class="text-on-surface-variant text-[1.3rem]">via CallMeBot (100% gratis)</p>
              </div>
            </div>
            <label class="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" [(ngModel)]="config.whatsapp_enabled" class="sr-only peer">
              <div class="w-14 h-7 bg-surface-container peer-focus:outline-none rounded-full peer
                          peer-checked:after:translate-x-7 after:content-[''] after:absolute after:top-0.5 after:left-[2px]
                          after:bg-white after:rounded-full after:h-6 after:w-6 after:transition-all
                          peer-checked:bg-[#25D366]"></div>
            </label>
          </div>

          @if (config.whatsapp_enabled) {
            <div class="space-y-4 animate-slide-up">
              <div>
                <label class="block font-bold text-[1.3rem] mb-1">Tu número de WhatsApp</label>
                <input type="text" [(ngModel)]="config.whatsapp_number"
                  placeholder="521234567890 (con código de país, sin + ni espacios)"
                  class="w-full bg-surface-container rounded-xl px-4 py-3 text-[1.4rem] outline-none focus:ring-2 focus:ring-primary/30">
              </div>
              <div class="bg-[#25D366]/10 border border-[#25D366]/30 rounded-xl p-4">
                <p class="font-bold text-[1.4rem] text-on-surface mb-2">📱 Cómo activar CallMeBot (GRATIS):</p>
                <ol class="space-y-2 text-[1.3rem] text-on-surface-variant list-decimal list-inside">
                  <li>Agrega <strong class="text-on-surface">+34 644 66 77 09</strong> como contacto "CallMeBot"</li>
                  <li>Envíale este mensaje por WhatsApp: <code class="bg-surface-container px-2 py-0.5 rounded">I allow callmebot to send me messages</code></li>
                  <li>Recibirás tu <strong class="text-on-surface">apikey</strong> automáticamente</li>
                  <li>Ponla en el archivo <code class="bg-surface-container px-2 py-0.5 rounded">backend/.env</code> como <code>CALLMEBOT_API_KEY</code></li>
                </ol>
              </div>
            </div>
          }
        </div>

        <!-- Email -->
        <div class="bg-white rounded-2xl p-6 shadow-md">
          <div class="flex items-center justify-between mb-5">
            <div class="flex items-center gap-3">
              <div class="w-12 h-12 bg-primary rounded-xl flex items-center justify-center">
                <mat-icon class="text-white text-[2.4rem]">mail</mat-icon>
              </div>
              <div>
                <h2 class="font-bold text-[1.8rem] text-on-surface">Email</h2>
                <p class="text-on-surface-variant text-[1.3rem]">via Gmail (gratis)</p>
              </div>
            </div>
            <label class="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" [(ngModel)]="config.email_enabled" class="sr-only peer">
              <div class="w-14 h-7 bg-surface-container peer-focus:outline-none rounded-full peer
                          peer-checked:after:translate-x-7 after:content-[''] after:absolute after:top-0.5 after:left-[2px]
                          after:bg-white after:rounded-full after:h-6 after:w-6 after:transition-all
                          peer-checked:bg-primary"></div>
            </label>
          </div>

          @if (config.email_enabled) {
            <div class="animate-slide-up">
              <label class="block font-bold text-[1.3rem] mb-1">Email para recibir alertas</label>
              <input type="email" [(ngModel)]="config.email"
                placeholder="admin@ejemplo.com"
                class="w-full bg-surface-container rounded-xl px-4 py-3 text-[1.4rem] outline-none focus:ring-2 focus:ring-primary/30">
            </div>
          }
        </div>

        <!-- Umbral de stock -->
        <div class="bg-white rounded-2xl p-6 shadow-md">
          <h2 class="font-bold text-[1.8rem] text-on-surface mb-4 flex items-center gap-2">
            <mat-icon class="text-secondary text-[2.5rem]">inventory_2</mat-icon>
            Umbral de Stock Bajo
          </h2>
          <p class="text-on-surface-variant text-[1.4rem] mb-4">Enviar alerta cuando un producto tenga menos de:</p>
          <div class="flex items-center gap-4">
            <input type="number" [(ngModel)]="config.low_stock_threshold" min="1" max="100"
              class="w-32 bg-surface-container rounded-xl px-4 py-3 text-[2rem] font-black text-center outline-none focus:ring-2 focus:ring-primary/30">
            <span class="text-on-surface-variant text-[1.6rem]">unidades</span>
          </div>
        </div>

        <!-- Botón guardar -->
        <button (click)="saveConfig()" [disabled]="saving()"
          class="w-full candy-gradient text-white py-4 rounded-xl font-black text-[1.6rem]
                 hover:opacity-90 active:scale-95 transition-all shadow-lg disabled:opacity-60">
          @if (saving()) { ⏳ Guardando... } @else { 💾 Guardar configuración }
        </button>
      </div>
    </div>
  `
})
export class AlertsComponent implements OnInit {
  config = { whatsapp_number: '', email: '', low_stock_threshold: 10, whatsapp_enabled: false, email_enabled: false };
  saving = signal(false);
  saved = signal(false);

  constructor(private http: HttpClient, private auth: AuthService) {}

  ngOnInit() {
    this.http.get<any>(`${environment.apiUrl}/analytics/alerts-config`, {
      headers: new HttpHeaders(this.auth.getAuthHeaders())
    }).subscribe({ next: d => { if (d) this.config = { ...this.config, ...d }; }, error: () => {} });
  }

  saveConfig() {
    this.saving.set(true);
    this.http.put(`${environment.apiUrl}/analytics/alerts-config`, this.config, {
      headers: new HttpHeaders(this.auth.getAuthHeaders())
    }).subscribe({
      next: () => { this.saving.set(false); this.saved.set(true); setTimeout(() => this.saved.set(false), 3000); },
      error: () => this.saving.set(false)
    });
  }
}

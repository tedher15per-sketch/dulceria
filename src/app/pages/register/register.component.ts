import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, MatIconModule],
  template: `
    <div class="min-h-screen flex items-center justify-center bg-surface relative overflow-hidden px-4 py-12">
      <!-- Fondo decorativo -->
      <div class="absolute inset-0 overflow-hidden pointer-events-none">
        <div class="absolute -top-32 -right-32 w-96 h-96 bg-primary/10 rounded-full blur-3xl"></div>
        <div class="absolute -bottom-32 -left-32 w-96 h-96 bg-secondary/10 rounded-full blur-3xl"></div>
      </div>

      <!-- Card registro -->
      <div class="popup-candy w-full max-w-md rounded-3xl p-10 shadow-2xl relative z-10 animate-bounce-in">
        <!-- Logo -->
        <div class="text-center mb-8">
          <img src="/assets/logo.webp" alt="La Casa de los Dulces" class="w-24 h-24 mx-auto rounded-full object-cover mb-4 border-4 border-white/30 shadow-lg">
          <h1 class="text-[2.8rem] font-headline text-white">¡Únete! 🍬</h1>
          <p class="text-white/80 text-[1.4rem] mt-1">Crea tu cuenta gratis</p>
        </div>

        <!-- Error -->
        @if (error()) {
          <div class="bg-white/20 border border-white/30 rounded-xl p-4 mb-6 text-center animate-slide-up">
            <p class="text-white text-[1.3rem] font-bold">{{ error() }}</p>
          </div>
        }

        <!-- Formulario -->
        <form (ngSubmit)="onRegister()" class="space-y-4">
          <div>
            <label class="block text-white font-bold text-[1.3rem] mb-2">👤 Nombre completo</label>
            <input type="text" name="name" [(ngModel)]="name" required placeholder="Tu nombre"
              class="w-full px-5 py-4 rounded-xl text-[1.4rem] outline-none focus:ring-2 focus:ring-white/50 transition-all">
          </div>

          <div>
            <label class="block text-white font-bold text-[1.3rem] mb-2">📧 Email</label>
            <input type="email" name="email" [(ngModel)]="email" required placeholder="tu@email.com"
              class="w-full px-5 py-4 rounded-xl text-[1.4rem] outline-none focus:ring-2 focus:ring-white/50 transition-all">
          </div>

          <div>
            <label class="block text-white font-bold text-[1.3rem] mb-2">📱 Teléfono (opcional)</label>
            <input type="tel" name="phone" [(ngModel)]="phone" placeholder="55 1234 5678"
              class="w-full px-5 py-4 rounded-xl text-[1.4rem] outline-none focus:ring-2 focus:ring-white/50 transition-all">
          </div>

          <div>
            <label class="block text-white font-bold text-[1.3rem] mb-2">🔒 Contraseña</label>
            <div class="relative">
              <input [type]="showPassword() ? 'text' : 'password'" name="password" [(ngModel)]="password"
                required placeholder="Mínimo 6 caracteres"
                class="w-full px-5 py-4 pr-14 rounded-xl text-[1.4rem] outline-none focus:ring-2 focus:ring-white/50 transition-all">
              <button type="button" (click)="showPassword.set(!showPassword())"
                class="absolute right-4 top-1/2 -translate-y-1/2 text-white/70 hover:text-white">
                <mat-icon>{{ showPassword() ? 'visibility_off' : 'visibility' }}</mat-icon>
              </button>
            </div>
            @if (password && password.length < 6) {
              <p class="text-white/70 text-[1.2rem] mt-1">⚠️ Mínimo 6 caracteres</p>
            }
          </div>

          <button type="submit" [disabled]="loading()"
            class="w-full bg-white text-primary font-black text-[1.6rem] py-4 rounded-xl
                   hover:bg-white/90 active:scale-95 transition-all shadow-lg mt-2
                   disabled:opacity-60 disabled:cursor-not-allowed">
            @if (loading()) {
              <span>⏳ Creando cuenta...</span>
            } @else {
              🎉 Crear mi cuenta
            }
          </button>
        </form>

        <div class="mt-8 text-center">
          <p class="text-white/80 text-[1.3rem]">
            ¿Ya tienes cuenta?
            <a routerLink="/login" class="text-white font-black underline hover:no-underline ml-1">Inicia sesión</a>
          </p>
          <a routerLink="/" class="text-white/60 text-[1.2rem] mt-3 block hover:text-white transition-colors">
            ← Volver a la tienda
          </a>
        </div>
      </div>
    </div>
  `
})
export class RegisterComponent {
  name = '';
  email = '';
  password = '';
  phone = '';
  error = signal('');
  loading = signal(false);
  showPassword = signal(false);

  constructor(private auth: AuthService, private router: Router) {}

  onRegister() {
    if (!this.name || !this.email || !this.password) {
      this.error.set('Por favor completa todos los campos requeridos');
      return;
    }
    if (this.password.length < 6) {
      this.error.set('La contraseña debe tener mínimo 6 caracteres');
      return;
    }

    this.loading.set(true);
    this.error.set('');

    this.auth.register(this.name, this.email, this.password, this.phone || undefined).subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigate(['/']);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(typeof err === 'string' ? err : 'Error al crear la cuenta');
      }
    });
  }
}

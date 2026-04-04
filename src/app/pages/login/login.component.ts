import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, MatIconModule],
  template: `
    <div class="min-h-screen flex items-center justify-center bg-surface relative overflow-hidden px-4">
      <!-- Fondo decorativo -->
      <div class="absolute inset-0 overflow-hidden pointer-events-none">
        <div class="absolute -top-32 -left-32 w-96 h-96 bg-primary/10 rounded-full blur-3xl"></div>
        <div class="absolute -bottom-32 -right-32 w-96 h-96 bg-secondary/10 rounded-full blur-3xl"></div>
        <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary-container/20 rounded-full blur-3xl"></div>
      </div>

      <!-- Card de login (popup-candy) -->
      <div class="popup-candy w-full max-w-md rounded-3xl p-10 shadow-2xl relative z-10 animate-bounce-in">
        <!-- Logo -->
        <div class="text-center mb-8">
          <img src="/assets/logo.jpg" onerror="this.style.display='none'" alt="La Casa de los Dulces" class="w-28 h-28 mx-auto rounded-full object-cover mb-4 border-4 border-white/30 shadow-lg bg-primary-container">
          <h1 class="text-[3rem] font-headline text-white">Bienvenida 🍭</h1>
          <p class="text-white/80 text-[1.4rem] mt-1">Inicia sesión en tu cuenta</p>
        </div>

        <!-- Error -->
        @if (error()) {
          <div class="bg-white/20 border border-white/30 rounded-xl p-4 mb-6 text-center animate-slide-up">
            <p class="text-white text-[1.3rem] font-bold">{{ error() }}</p>
          </div>
        }

        <!-- Formulario -->
        <form (ngSubmit)="onLogin()" #loginForm="ngForm" class="space-y-5">
          <div>
            <label class="block text-white font-bold text-[1.3rem] mb-2">📧 Email</label>
            <input
              id="login-email"
              type="email"
              name="email"
              [(ngModel)]="email"
              required
              placeholder="tu@email.com"
              class="w-full px-5 py-4 rounded-xl text-[1.4rem] outline-none transition-all
                     focus:ring-2 focus:ring-white/50 focus:bg-white/25"
            >
          </div>

          <div>
            <label class="block text-white font-bold text-[1.3rem] mb-2">🔒 Contraseña</label>
            <div class="relative">
              <input
                id="login-password"
                [type]="showPassword() ? 'text' : 'password'"
                name="password"
                [(ngModel)]="password"
                required
                placeholder="••••••••"
                class="w-full px-5 py-4 pr-14 rounded-xl text-[1.4rem] outline-none transition-all
                       focus:ring-2 focus:ring-white/50 focus:bg-white/25"
              >
              <button type="button" (click)="showPassword.set(!showPassword())"
                class="absolute right-4 top-1/2 -translate-y-1/2 text-white/70 hover:text-white">
                <mat-icon>{{ showPassword() ? 'visibility_off' : 'visibility' }}</mat-icon>
              </button>
            </div>
          </div>

          <button
            id="login-submit"
            type="submit"
            [disabled]="loading()"
            class="w-full bg-white text-primary font-black text-[1.6rem] py-4 rounded-xl
                   hover:bg-white/90 active:scale-95 transition-all shadow-lg mt-2
                   disabled:opacity-60 disabled:cursor-not-allowed">
            @if (loading()) {
              <span class="flex items-center justify-center gap-2">
                <span class="animate-spin text-[1.8rem]">⏳</span> Entrando...
              </span>
            } @else {
              🍬 Iniciar Sesión
            }
          </button>
        </form>

        <div class="mt-8 text-center">
          <p class="text-white/80 text-[1.3rem]">
            ¿No tienes cuenta?
            <a routerLink="/register" class="text-white font-black underline hover:no-underline ml-1">Regístrate aquí</a>
          </p>
          <a routerLink="/" class="text-white/60 text-[1.2rem] mt-3 block hover:text-white transition-colors">
            ← Volver a la tienda
          </a>
        </div>
      </div>
    </div>
  `
})
export class LoginComponent {
  email = '';
  password = '';
  error = signal('');
  loading = signal(false);
  showPassword = signal(false);

  constructor(private auth: AuthService, private router: Router) {}

  onLogin() {
    if (!this.email || !this.password) {
      this.error.set('Por favor completa todos los campos');
      return;
    }

    this.loading.set(true);
    this.error.set('');

    this.auth.login(this.email, this.password).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.router.navigate([res.user.role === 'admin' ? '/admin' : '/']);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(typeof err === 'string' ? err : 'Error al iniciar sesión');
      }
    });
  }
}

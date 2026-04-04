import { environment } from '../../../../environments/environment';
import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-comments-admin',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  template: `
    <div>
      <header class="mb-8">
        <h1 class="font-headline text-primary text-[3.5rem]">Comentarios 💬</h1>
        <p class="text-on-surface-variant text-[1.5rem]">Modera las reseñas de tus clientes</p>
      </header>

      <!-- Filtros -->
      <div class="flex gap-3 mb-6">
        @for (opt of [{ v: 'all', l: 'Todos' }, { v: 'pending', l: '⏳ Pendientes' }, { v: 'approved', l: '✅ Aprobados' }]; track opt.v) {
          <button (click)="filter.set(opt.v)"
            [class.bg-primary]="filter() === opt.v"
            [class.text-white]="filter() === opt.v"
            [class.bg-white]="filter() !== opt.v"
            class="px-4 py-2 rounded-full text-[1.3rem] font-bold shadow-sm hover:scale-105 transition-all">{{ opt.l }}
          </button>
        }
      </div>

      @if (loading()) {
        <div class="space-y-4">
          @for (n of [1,2,3]; track n) {
            <div class="h-24 bg-surface-container rounded-2xl animate-pulse"></div>
          }
        </div>
      } @else {
        <div class="space-y-4">
          @for (comment of filteredComments(); track comment.id) {
            <div class="bg-white rounded-2xl p-5 shadow-md" [class.border-l-4]="!comment.approved"
                 [class.border-secondary]="!comment.approved">
              <div class="flex items-start justify-between gap-4">
                <div class="flex-1">
                  <div class="flex items-center gap-3 mb-2">
                    <div class="w-10 h-10 candy-gradient rounded-full flex items-center justify-center text-white font-black text-[1.6rem]">
                      {{ (comment.author_name || comment.user_name || '?')[0].toUpperCase() }}
                    </div>
                    <div>
                      <p class="font-bold text-[1.4rem]">{{ comment.author_name || comment.user_name }}</p>
                      <p class="text-on-surface-variant text-[1.2rem]">{{ comment.product_name }} • {{ comment.created_at | date:'dd/MM/yyyy' }}</p>
                    </div>
                    <div class="flex gap-0.5 stars-yellow">
                      @for (s of stars(comment.rating || 5); track $index) {
                        <mat-icon class="text-[1.6rem]">star</mat-icon>
                      }
                    </div>
                  </div>
                  <p class="text-on-surface text-[1.4rem] italic pl-13">"{{ comment.text }}"</p>
                </div>

                <div class="flex gap-2 shrink-0">
                  @if (!comment.approved) {
                    <button (click)="moderate(comment.id, true)"
                      class="bg-tertiary-container text-on-tertiary-container px-4 py-2 rounded-xl text-[1.2rem] font-bold hover:scale-105 transition-transform flex items-center gap-1">
                      <mat-icon class="text-[1.6rem]">check</mat-icon> Aprobar
                    </button>
                  }
                  <button (click)="deleteComment(comment.id)"
                    class="bg-error-container text-on-error-container px-4 py-2 rounded-xl text-[1.2rem] font-bold hover:scale-105 transition-transform flex items-center gap-1">
                    <mat-icon class="text-[1.6rem]">delete</mat-icon>
                  </button>
                </div>
              </div>
            </div>
          }

          @if (!filteredComments().length) {
            <div class="text-center py-16">
              <p class="text-[6rem]">💬</p>
              <p class="text-on-surface-variant text-[1.8rem] font-bold mt-4">No hay comentarios</p>
            </div>
          }
        </div>
      }
    </div>
  `
})
export class CommentsAdminComponent implements OnInit {
  comments = signal<any[]>([]);
  loading = signal(true);
  filter = signal<string>('all');

  filteredComments = () => {
    const f = this.filter();
    const all = this.comments();
    if (f === 'pending') return all.filter(c => !c.approved);
    if (f === 'approved') return all.filter(c => c.approved);
    return all;
  };

  constructor(private http: HttpClient, private auth: AuthService) {}

  ngOnInit() { this.loadComments(); }

  loadComments() {
    this.http.get<any[]>(`${environment.apiUrl}/comments/admin/all`, {
      headers: new HttpHeaders(this.auth.getAuthHeaders())
    }).subscribe({ next: d => { this.comments.set(d); this.loading.set(false); }, error: () => this.loading.set(false) });
  }

  moderate(id: number, approved: boolean) {
    this.http.patch(`${environment.apiUrl}/comments/${id}`, { approved }, {
      headers: new HttpHeaders(this.auth.getAuthHeaders())
    }).subscribe({ next: () => this.loadComments(), error: () => {} });
  }

  deleteComment(id: number) {
    this.http.delete(`${environment.apiUrl}/comments/${id}`, {
      headers: new HttpHeaders(this.auth.getAuthHeaders())
    }).subscribe({ next: () => this.comments.update(c => c.filter(x => x.id !== id)), error: () => {} });
  }

  stars(n: number) { return Array(n).fill(0); }
}

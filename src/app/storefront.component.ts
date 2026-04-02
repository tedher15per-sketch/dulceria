import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { HttpClient } from '@angular/common/http';
import { CandyService, Product, Category } from './services/candy.service';
import { CartService } from './services/cart.service';
import { AuthService } from './services/auth.service';

@Component({
  selector: 'app-storefront',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, MatIconModule],
  templateUrl: './storefront.component.html',
})
export class StorefrontComponent implements OnInit {
  private candyService = inject(CandyService);
  private cartService = inject(CartService);
  auth = inject(AuthService);
  private router = inject(Router);
  private http = inject(HttpClient);

  products = signal<Product[]>([]);
  categories = signal<Category[]>([]);
  featuredProducts = signal<Product[]>([]);
  loading = signal(true);
  searchQuery = signal('');
  selectedCategory = signal('');
  totalItems = this.cartService.totalItems;
  showCartToast = signal(false);
  toastProductName = signal('');

  steps = [
    { num: 1, icon: '🔍', title: 'Elige tus dulces', desc: 'Explora nuestra selección y agrega lo que más te guste al carrito.' },
    { num: 2, icon: '🛒', title: 'Confirma tu pedido', desc: 'Revisa tu carrito y elige la hora en que pasarás a recogerlo.' },
    { num: 3, icon: '🏪', title: 'Recoge en tienda', desc: '¡Ven a la tienda en el horario elegido y disfruta tus dulces!' },
  ];
  currentPage = signal(1);
  totalPages = signal(1);
  totalProducts = signal(0);
  showCommentModal = signal(false);
  selectedProduct = signal<Product | null>(null);
  newComment = signal('');
  newRating = signal(5);
  comments = signal<any[]>([]);

  ngOnInit() {
    this.loadCategories();
    this.loadProducts();
    this.loadFeatured();
    this.loadComments();
    this.trackPageView();
  }

  trackPageView() {
    this.http.post('http://localhost:3001/api/analytics/pageview', { page: '/' }).subscribe({ error: () => {} });
  }

  loadCategories() {
    this.candyService.getCategories().subscribe({
      next: cats => this.categories.set(cats),
      error: () => {}
    });
  }

  loadProducts(page = 1) {
    this.loading.set(true);
    this.candyService.getProducts({
      search: this.searchQuery() || undefined,
      category: this.selectedCategory() || undefined,
      page,
      limit: 8
    }).subscribe({
      next: res => {
        this.products.set(res.products);
        this.currentPage.set(res.pagination.page);
        this.totalPages.set(res.pagination.pages);
        this.totalProducts.set(res.pagination.total);
        this.loading.set(false);
      },
      error: () => {
        this.products.set(this.getMockProducts());
        this.loading.set(false);
      }
    });
  }

  loadFeatured() {
    this.candyService.getProducts({ featured: true, limit: 4 }).subscribe({
      next: res => this.featuredProducts.set(res.products),
      error: () => this.featuredProducts.set(this.getMockProducts().slice(0, 4))
    });
  }

  loadComments() {
    this.http.get<any[]>('http://localhost:3001/api/comments').subscribe({
      next: data => this.comments.set(data),
      error: () => this.comments.set(this.getMockComments())
    });
  }

  onSearch() { this.loadProducts(1); }

  selectCategory(slug: string) {
    this.selectedCategory.set(this.selectedCategory() === slug ? '' : slug);
    this.loadProducts(1);
  }

  addToCart(product: Product) {
    this.cartService.addItem({
      product_id: product.id,
      name: product.name,
      price: product.price,
      quantity: 1,
      image_url: product.image_url
    });
    this.toastProductName.set(product.name);
    this.showCartToast.set(true);
    setTimeout(() => this.showCartToast.set(false), 2500);
  }

  getStockStatus(product: Product): 'ok' | 'low' | 'out' {
    if (product.stock === 0) return 'out';
    if (product.stock <= product.low_stock_at) return 'low';
    return 'ok';
  }

  stars(n: number): number[] { return Array(n).fill(0); }

  getMockProducts(): Product[] {
    return [
      { id: 1, name: 'Paleta de Tamarindo', description: 'Deliciosa paleta con chile', price: 10, stock: 50, category_id: 1, category_name: 'Paletas', category_slug: 'paletas', image_url: 'https://picsum.photos/seed/paleta/400/400', is_featured: true, is_active: true, views: 10, low_stock_at: 10, created_at: '' },
      { id: 2, name: 'Gomitas Ositos', description: 'Gomitas surtidas de colores', price: 25, stock: 120, category_id: 2, category_name: 'Gomitas', category_slug: 'gomitas', image_url: 'https://picsum.photos/seed/gomi/400/400', is_featured: true, is_active: true, views: 45, low_stock_at: 10, created_at: '' },
      { id: 3, name: 'Chocolate Artesanal', description: 'Chocolate oscuro con almendras', price: 45, stock: 30, category_id: 3, category_name: 'Chocolates', category_slug: 'chocolates', image_url: 'https://picsum.photos/seed/choco/400/400', is_featured: true, is_active: true, views: 88, low_stock_at: 10, created_at: '' },
      { id: 4, name: 'Caramelo de Leche', description: 'Suaves caramelos de vainilla', price: 5, stock: 200, category_id: 5, category_name: 'Caramelos', category_slug: 'caramelos', image_url: 'https://picsum.photos/seed/cara/400/400', is_featured: false, is_active: true, views: 15, low_stock_at: 10, created_at: '' },
      { id: 5, name: 'Trufas de Cajeta', description: 'Trufas artesanales de chocolate belga', price: 60, stock: 5, category_id: 3, category_name: 'Chocolates', category_slug: 'chocolates', image_url: 'https://picsum.photos/seed/trufa/400/400', is_featured: true, is_active: true, views: 120, low_stock_at: 10, created_at: '' },
      { id: 6, name: 'Pepitas con Chile', description: 'Pepitas con cobertura de chile y limón', price: 15, stock: 8, category_id: 4, category_name: 'Tradicionales', category_slug: 'tradicionales', image_url: 'https://picsum.photos/seed/pepita/400/400', is_featured: false, is_active: true, views: 30, low_stock_at: 10, created_at: '' },
      { id: 7, name: 'Paleta Pulparindo', description: 'Extra picante y sabrosa', price: 8, stock: 75, category_id: 1, category_name: 'Paletas', category_slug: 'paletas', image_url: 'https://picsum.photos/seed/pulpa/400/400', is_featured: false, is_active: true, views: 55, low_stock_at: 10, created_at: '' },
      { id: 8, name: 'Gomitas Día de Muertos', description: 'Sabores tropicales', price: 30, stock: 40, category_id: 2, category_name: 'Gomitas', category_slug: 'gomitas', image_url: 'https://picsum.photos/seed/gomi2/400/400', is_featured: false, is_active: true, views: 22, low_stock_at: 10, created_at: '' },
    ];
  }

  getMockComments() {
    return [
      { id: 1, author_name: 'María López', rating: 5, text: '¡Las paletas de tamarindo son increíbles! Super auténticas y deliciosas. 100% recomendadas 🍭', created_at: '2026-03-15', product_id: 1 },
      { id: 2, author_name: 'Carlos Mendoza', rating: 5, text: 'Las trufas de cajeta son lo mejor que he probado. El chocolate es de primera calidad.', created_at: '2026-03-20', product_id: 5 },
      { id: 3, author_name: 'Ana García', rating: 4, text: 'Excelente servicio y los dulces siempre frescos. El carrito de gomitas es un acierto!', created_at: '2026-03-28', product_id: 2 },
    ];
  }
}

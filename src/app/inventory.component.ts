import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService } from './services/auth.service';
import { CandyService, Product, Category } from './services/candy.service';

@Component({
  selector: 'app-inventory',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  templateUrl: './inventory.component.html',
})
export class InventoryComponent implements OnInit {
  products = signal<Product[]>([]);
  categories = signal<Category[]>([]);
  loading = signal(true);
  searchQuery = signal('');
  showModal = signal(false);
  editingProduct = signal<Partial<Product> | null>(null);
  saving = signal(false);
  totalProducts = signal(0);
  lowStockCount = signal(0);
  outOfStockCount = signal(0);

  constructor(
    private candyService: CandyService,
    private auth: AuthService,
    private http: HttpClient
  ) {}

  ngOnInit() {
    this.loadProducts();
    this.candyService.getCategories().subscribe({ next: cats => this.categories.set(cats), error: () => {} });
  }

  loadProducts() {
    this.loading.set(true);
    this.candyService.getProducts({ search: this.searchQuery() || undefined, limit: 50 }).subscribe({
      next: res => {
        this.products.set(res.products);
        this.totalProducts.set(res.pagination.total);
        this.lowStockCount.set(res.products.filter(p => p.stock > 0 && p.stock <= p.low_stock_at).length);
        this.outOfStockCount.set(res.products.filter(p => p.stock === 0).length);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  openNew() {
    this.editingProduct.set({ name: '', description: '', price: 0, stock: 0, category_id: undefined, image_url: '', is_featured: false, low_stock_at: 10 });
    this.showModal.set(true);
  }

  openEdit(product: Product) {
    this.editingProduct.set({ ...product });
    this.showModal.set(true);
  }

  closeModal() { this.showModal.set(false); this.editingProduct.set(null); }

  saveProduct() {
    const p = this.editingProduct();
    if (!p || !p.name || !p.price) return;
    this.saving.set(true);

    const obs = p.id
      ? this.candyService.updateProduct(p.id, p)
      : this.candyService.createProduct(p);

    obs.subscribe({
      next: () => { this.saving.set(false); this.closeModal(); this.loadProducts(); },
      error: () => this.saving.set(false)
    });
  }

  deleteProduct(id: number) {
    if (!confirm('¿Eliminar este producto?')) return;
    this.candyService.deleteProduct(id).subscribe({ next: () => this.loadProducts(), error: () => {} });
  }

  getStockStatus(p: Product): 'ok' | 'low' | 'out' {
    if (p.stock === 0) return 'out';
    if (p.stock <= p.low_stock_at) return 'low';
    return 'ok';
  }

  Math = Math;

  updateField(field: string, value: unknown) {
    this.editingProduct.update(p => p ? { ...p, [field]: value } : null);
  }
}

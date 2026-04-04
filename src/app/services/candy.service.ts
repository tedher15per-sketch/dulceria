import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';

export interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  stock: number;
  category_id: number;
  category_name: string;
  category_slug: string;
  image_url: string;
  is_featured: boolean;
  is_active: boolean;
  views: number;
  low_stock_at: number;
  created_at: string;
}

export interface ProductsResponse {
  products: Product[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  icon: string;
}

@Injectable({ providedIn: 'root' })
export class CandyService {
  private readonly API = environment.apiUrl;

  constructor(private http: HttpClient, private auth: AuthService) {}

  getProducts(filters?: {
    search?: string;
    category?: string;
    sort?: string;
    order?: string;
    page?: number;
    limit?: number;
    featured?: boolean;
  }) {
    let params = new HttpParams();
    if (filters?.search) params = params.set('search', filters.search);
    if (filters?.category) params = params.set('category', filters.category);
    if (filters?.sort) params = params.set('sort', filters.sort);
    if (filters?.order) params = params.set('order', filters.order);
    if (filters?.page) params = params.set('page', filters.page.toString());
    if (filters?.limit) params = params.set('limit', filters.limit.toString());
    if (filters?.featured) params = params.set('featured', 'true');

    return this.http.get<ProductsResponse>(`${this.API}/products`, { params });
  }

  getProduct(id: number) {
    return this.http.get<Product & { comments: unknown[] }>(`${this.API}/products/${id}`);
  }

  getCategories() {
    return this.http.get<Category[]>(`${this.API}/products/categories`);
  }

  createProduct(data: Partial<Product>) {
    return this.http.post<Product>(`${this.API}/products`, data, {
      headers: this.auth.getAuthHeaders()
    });
  }

  updateProduct(id: number, data: Partial<Product>) {
    return this.http.put<Product>(`${this.API}/products/${id}`, data, {
      headers: this.auth.getAuthHeaders()
    });
  }

  deleteProduct(id: number) {
    return this.http.delete(`${this.API}/products/${id}`, {
      headers: this.auth.getAuthHeaders()
    });
  }
}

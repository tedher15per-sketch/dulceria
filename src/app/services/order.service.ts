import { environment } from '../../environments/environment';
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AuthService } from './auth.service';

export interface OrderItem {
  product_id: number;
  quantity: number;
}

export interface Order {
  id: number;
  user_id: number;
  status: 'pending' | 'ready' | 'delivered' | 'cancelled';
  total: number;
  pickup_time: string;
  customer_name: string;
  customer_phone: string;
  notes: string;
  items: { product_name: string; quantity: number; unit_price: number }[];
  created_at: string;
}

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly API = `${environment.apiUrl}/orders`;

  constructor(private http: HttpClient, private auth: AuthService) {}

  createOrder(data: {
    items: OrderItem[];
    pickup_time?: string;
    customer_name?: string;
    customer_phone?: string;
    notes?: string;
  }) {
    return this.http.post<Order>(this.API, data, {
      headers: this.auth.getAuthHeaders()
    });
  }

  getMyOrders() {
    return this.http.get<Order[]>(this.API, {
      headers: this.auth.getAuthHeaders()
    });
  }

  // Admin: todos los pedidos
  getAllOrders(status?: string) {
    const params = status ? `?status=${status}` : '';
    return this.http.get<Order[]>(`${this.API}${params}`, {
      headers: this.auth.getAuthHeaders()
    });
  }

  updateStatus(id: number, status: string) {
    return this.http.patch<Order>(`${this.API}/${id}/status`, { status }, {
      headers: this.auth.getAuthHeaders()
    });
  }
}

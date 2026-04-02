import { Component, signal, inject } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { CartService } from '../../services/cart.service';
import { OrderService } from '../../services/order.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, MatIconModule, CurrencyPipe],
  templateUrl: './cart.component.html',
})
export class CartComponent {
  cart = inject(CartService);
  auth = inject(AuthService);
  private orderService = inject(OrderService);

  pickupTime = '';
  notes = '';
  loading = signal(false);
  error = signal('');
  orderSuccess = signal(false);
  orderId = signal(0);

  subtotal(price: number, quantity: number) {
    return price * quantity;
  }

  placeOrder() {
    if (!this.auth.isLoggedIn()) return;
    if (this.cart.isEmpty()) return;

    this.loading.set(true);
    this.error.set('');

    const items = this.cart.items().map(i => ({ product_id: i.product_id, quantity: i.quantity }));

    this.orderService.createOrder({
      items,
      pickup_time: this.pickupTime || undefined,
      notes: this.notes || undefined,
    }).subscribe({
      next: (order) => {
        this.loading.set(false);
        this.orderId.set(order.id);
        this.cart.clear();
        this.orderSuccess.set(true);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err.error?.error || 'Error al crear el pedido');
      }
    });
  }
}

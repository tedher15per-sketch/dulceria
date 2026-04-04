import { Injectable, signal, computed } from '@angular/core';

export interface CartItem {
  product_id: number;
  name: string;
  price: number;
  quantity: number;
  image_url?: string;
}

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly STORAGE_KEY = 'dulceria_cart';

  private _items = signal<CartItem[]>(this.loadCart());

  readonly items = this._items.asReadonly();
  readonly totalItems = computed(() => this._items().reduce((sum, i) => sum + i.quantity, 0));
  readonly totalPrice = computed(() => this._items().reduce((sum, i) => sum + i.price * i.quantity, 0));
  readonly isEmpty = computed(() => this._items().length === 0);

  addItem(item: CartItem) {
    const current = this._items();
    const existing = current.find(i => i.product_id === item.product_id);

    if (existing) {
      this._items.set(current.map(i =>
        i.product_id === item.product_id
          ? { ...i, quantity: i.quantity + item.quantity }
          : i
      ));
    } else {
      this._items.set([...current, item]);
    }
    this.saveCart();
  }

  removeItem(productId: number) {
    this._items.set(this._items().filter(i => i.product_id !== productId));
    this.saveCart();
  }

  updateQuantity(productId: number, quantity: number) {
    if (quantity <= 0) {
      this.removeItem(productId);
      return;
    }
    this._items.set(this._items().map(i =>
      i.product_id === productId ? { ...i, quantity } : i
    ));
    this.saveCart();
  }

  clear() {
    this._items.set([]);
    localStorage.removeItem(this.STORAGE_KEY);
  }

  private saveCart() {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this._items()));
  }

  private loadCart(): CartItem[] {
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      return raw && raw !== 'undefined' ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }
}

import { Request, Response } from 'express';
import { query } from '../config/database.js';
import { sendNewOrderAlert } from '../services/whatsapp.service.js';
import { sendNewOrderEmail, sendOrderConfirmationEmail } from '../services/email.service.js';
import { AuthRequest } from '../middleware/auth.middleware.js';

// POST /api/orders — crear pedido (pickup store)
export async function createOrder(req: AuthRequest, res: Response): Promise<void> {
  const { items, pickup_time, customer_name, customer_phone, notes } = req.body;

  if (!items || !Array.isArray(items) || items.length === 0) {
    res.status(400).json({ error: 'El pedido debe tener al menos un producto' });
    return;
  }

  const client = await (await import('../config/database.js')).pool.connect();

  try {
    await client.query('BEGIN');

    // Calcular total y verificar stock
    let total = 0;
    const itemsDetail: string[] = [];

    for (const item of items) {
      const productResult = await client.query(
        'SELECT id, name, price, stock FROM products WHERE id = $1 AND is_active = true',
        [item.product_id]
      );

      if (!productResult.rows.length) {
        await client.query('ROLLBACK');
        res.status(404).json({ error: `Producto ${item.product_id} no encontrado` });
        return;
      }

      const product = productResult.rows[0];

      if (product.stock < item.quantity) {
        await client.query('ROLLBACK');
        res.status(409).json({ error: `Stock insuficiente para ${product.name}. Disponible: ${product.stock}` });
        return;
      }

      total += product.price * item.quantity;
      itemsDetail.push(`• ${product.name} x${item.quantity} = $${(product.price * item.quantity).toFixed(2)}`);
    }

    // Crear la orden
    const orderResult = await client.query(
      `INSERT INTO orders (user_id, total, pickup_time, customer_name, customer_phone, notes)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [req.user?.id || null, total, pickup_time || null, customer_name || req.user?.name || 'Invitado', customer_phone || null, notes || null]
    );

    const order = orderResult.rows[0];

    // Insertar items y actualizar stock
    for (const item of items) {
      const productResult = await client.query('SELECT name, price FROM products WHERE id = $1', [item.product_id]);
      const product = productResult.rows[0];

      await client.query(
        `INSERT INTO order_items (order_id, product_id, quantity, unit_price, product_name)
         VALUES ($1, $2, $3, $4, $5)`,
        [order.id, item.product_id, item.quantity, product.price, product.name]
      );

      // Reducir stock
      await client.query('UPDATE products SET stock = stock - $1 WHERE id = $2', [item.quantity, item.product_id]);
    }

    await client.query('COMMIT');

    // Notificaciones asíncronas (no bloqueantes)
    const itemsText = itemsDetail.join('\n');
    sendNewOrderAlert(order.id, order.customer_name, order.total).catch(console.error);
    sendNewOrderEmail(order.id, order.customer_name, order.total, itemsText).catch(console.error);

    // Email de confirmación al cliente (si tiene cuenta)
    if (req.user?.email && pickup_time) {
      const pickupDate = new Date(pickup_time).toLocaleString('es-MX');
      sendOrderConfirmationEmail(req.user.email, order.id, pickupDate).catch(console.error);
    }

    res.status(201).json({ ...order, items: itemsDetail });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error creando pedido:', err);
    res.status(500).json({ error: 'Error al crear el pedido' });
  } finally {
    client.release();
  }
}

// GET /api/orders — mis pedidos (cliente) o todos (admin)
export async function getOrders(req: AuthRequest, res: Response): Promise<void> {
  try {
    const isAdmin = req.user?.role === 'admin';
    const { status, page = 1, limit = 20 } = req.query;

    let sql = `
      SELECT o.*,
        json_agg(json_build_object('product_name', oi.product_name, 'quantity', oi.quantity, 'unit_price', oi.unit_price)) AS items
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
      WHERE 1=1
    `;
    const params: unknown[] = [];
    let paramCount = 1;

    if (!isAdmin) {
      sql += ` AND o.user_id = $${paramCount}`;
      params.push(req.user?.id);
      paramCount++;
    }

    if (status) {
      sql += ` AND o.status = $${paramCount}`;
      params.push(status);
      paramCount++;
    }

    sql += ` GROUP BY o.id ORDER BY o.created_at DESC`;

    const pageNum = parseInt(page as string) || 1;
    const limitNum = parseInt(limit as string) || 20;
    sql += ` LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    params.push(limitNum, (pageNum - 1) * limitNum);

    const result = await query(sql, params);
    res.json(result.rows);
  } catch (err) {
    console.error('Error obteniendo pedidos:', err);
    res.status(500).json({ error: 'Error al obtener pedidos' });
  }
}

// PATCH /api/orders/:id/status (admin)
export async function updateOrderStatus(req: AuthRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const { status } = req.body;

  const validStatuses = ['pending', 'ready', 'delivered', 'cancelled'];
  if (!validStatuses.includes(status)) {
    res.status(400).json({ error: 'Estado inválido. Opciones: pending, ready, delivered, cancelled' });
    return;
  }

  try {
    const result = await query(
      'UPDATE orders SET status = $1 WHERE id = $2 RETURNING *',
      [status, id]
    );

    if (!result.rows.length) {
      res.status(404).json({ error: 'Pedido no encontrado' });
      return;
    }

    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Error al actualizar estado del pedido' });
  }
}

// GET /api/orders/:id
export async function getOrder(req: AuthRequest, res: Response): Promise<void> {
  try {
    const result = await query(
      `SELECT o.*,
        json_agg(json_build_object('product_name', oi.product_name, 'quantity', oi.quantity, 'unit_price', oi.unit_price)) AS items
       FROM orders o
       LEFT JOIN order_items oi ON o.id = oi.order_id
       WHERE o.id = $1
       GROUP BY o.id`,
      [req.params.id]
    );

    if (!result.rows.length) {
      res.status(404).json({ error: 'Pedido no encontrado' });
      return;
    }

    // Solo admin o el dueño del pedido
    const order = result.rows[0];
    if (req.user?.role !== 'admin' && order.user_id !== req.user?.id) {
      res.status(403).json({ error: 'Sin permiso para ver este pedido' });
      return;
    }

    res.json(order);
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener pedido' });
  }
}

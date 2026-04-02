import { Request, Response } from 'express';
import { query } from '../config/database.js';
import { sendLowStockAlert } from '../services/whatsapp.service.js';
import { sendLowStockEmailAlert } from '../services/email.service.js';

// GET /api/products — listar con filtros
export async function getProducts(req: Request, res: Response): Promise<void> {
  const { search, category, sort = 'created_at', order = 'DESC', page = 1, limit = 12, featured } = req.query;

  let sql = `
    SELECT p.*, c.name AS category_name, c.slug AS category_slug
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    WHERE p.is_active = true
  `;
  const params: unknown[] = [];
  let paramCount = 1;

  if (search) {
    sql += ` AND (p.name ILIKE $${paramCount} OR p.description ILIKE $${paramCount})`;
    params.push(`%${search}%`);
    paramCount++;
  }

  if (category) {
    sql += ` AND c.slug = $${paramCount}`;
    params.push(category);
    paramCount++;
  }

  if (featured === 'true') {
    sql += ` AND p.is_featured = true`;
  }

  const validSorts = ['created_at', 'price', 'name', 'stock', 'views'];
  const sortCol = validSorts.includes(sort as string) ? sort : 'created_at';
  const sortOrder = order === 'ASC' ? 'ASC' : 'DESC';
  sql += ` ORDER BY p.${sortCol} ${sortOrder}`;

  const pageNum = parseInt(page as string) || 1;
  const limitNum = parseInt(limit as string) || 12;
  const offset = (pageNum - 1) * limitNum;

  sql += ` LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
  params.push(limitNum, offset);

  try {
    const result = await query(sql, params);

    // Contar total
    let countSql = `SELECT COUNT(*) FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE p.is_active = true`;
    const countParams: unknown[] = [];
    let countParam = 1;
    if (search) { countSql += ` AND (p.name ILIKE $${countParam} OR p.description ILIKE $${countParam})`; countParams.push(`%${search}%`); countParam++; }
    if (category) { countSql += ` AND c.slug = $${countParam}`; countParams.push(category); }

    const countResult = await query(countSql, countParams);
    const total = parseInt(countResult.rows[0].count);

    res.json({
      products: result.rows,
      pagination: { total, page: pageNum, limit: limitNum, pages: Math.ceil(total / limitNum) }
    });
  } catch (err) {
    console.error('Error obteniendo productos:', err);
    res.status(500).json({ error: 'Error al obtener productos' });
  }
}

// GET /api/products/:id
export async function getProduct(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;

    // Incrementar vistas
    await query('UPDATE products SET views = views + 1 WHERE id = $1', [id]);

    const result = await query(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.id = $1 AND p.is_active = true`,
      [id]
    );

    if (!result.rows.length) {
      res.status(404).json({ error: 'Producto no encontrado' });
      return;
    }

    // Comentarios aprobados del producto
    const comments = await query(
      `SELECT co.*, u.name AS user_name, u.avatar_url
       FROM comments co
       LEFT JOIN users u ON co.user_id = u.id
       WHERE co.product_id = $1 AND co.approved = true
       ORDER BY co.created_at DESC`,
      [id]
    );

    res.json({ ...result.rows[0], comments: comments.rows });
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener producto' });
  }
}

// POST /api/products (admin)
export async function createProduct(req: Request, res: Response): Promise<void> {
  const { name, description, price, stock, category_id, image_url, is_featured, low_stock_at } = req.body;

  if (!name || price === undefined) {
    res.status(400).json({ error: 'Nombre y precio son requeridos' });
    return;
  }

  try {
    const result = await query(
      `INSERT INTO products (name, description, price, stock, category_id, image_url, is_featured, low_stock_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [name, description, price, stock || 0, category_id || null, image_url || null, is_featured || false, low_stock_at || 10]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Error creando producto:', err);
    res.status(500).json({ error: 'Error al crear producto' });
  }
}

// PUT /api/products/:id (admin)
export async function updateProduct(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const { name, description, price, stock, category_id, image_url, is_featured, is_active, low_stock_at } = req.body;

  try {
    const result = await query(
      `UPDATE products SET
        name = COALESCE($1, name),
        description = COALESCE($2, description),
        price = COALESCE($3, price),
        stock = COALESCE($4, stock),
        category_id = COALESCE($5, category_id),
        image_url = COALESCE($6, image_url),
        is_featured = COALESCE($7, is_featured),
        is_active = COALESCE($8, is_active),
        low_stock_at = COALESCE($9, low_stock_at)
       WHERE id = $10 RETURNING *`,
      [name, description, price, stock, category_id, image_url, is_featured, is_active, low_stock_at, id]
    );

    if (!result.rows.length) {
      res.status(404).json({ error: 'Producto no encontrado' });
      return;
    }

    const product = result.rows[0];

    // Disparar alertas si stock es bajo
    if (stock !== undefined && product.stock <= product.low_stock_at) {
      sendLowStockAlert(product.name, product.stock).catch(console.error);
      sendLowStockEmailAlert(product.name, product.stock).catch(console.error);
    }

    res.json(product);
  } catch (err) {
    console.error('Error actualizando producto:', err);
    res.status(500).json({ error: 'Error al actualizar producto' });
  }
}

// DELETE /api/products/:id (admin — soft delete)
export async function deleteProduct(req: Request, res: Response): Promise<void> {
  try {
    await query('UPDATE products SET is_active = false WHERE id = $1', [req.params.id]);
    res.json({ message: 'Producto eliminado correctamente' });
  } catch (err) {
    res.status(500).json({ error: 'Error al eliminar producto' });
  }
}

// GET /api/categories
export async function getCategories(_req: Request, res: Response): Promise<void> {
  try {
    const result = await query('SELECT * FROM categories ORDER BY name');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener categorías' });
  }
}

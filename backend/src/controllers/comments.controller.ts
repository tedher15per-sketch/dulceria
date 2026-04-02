import { Request, Response } from 'express';
import { query } from '../config/database.js';
import { AuthRequest } from '../middleware/auth.middleware.js';

// POST /api/comments — dejar comentario
export async function createComment(req: AuthRequest, res: Response): Promise<void> {
  const { product_id, rating, text } = req.body;

  if (!product_id || !text) {
    res.status(400).json({ error: 'Producto y texto son requeridos' });
    return;
  }

  if (rating && (rating < 1 || rating > 5)) {
    res.status(400).json({ error: 'La calificación debe ser entre 1 y 5' });
    return;
  }

  try {
    const result = await query(
      `INSERT INTO comments (user_id, product_id, rating, text, author_name)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [req.user?.id || null, product_id, rating || null, text, req.user?.name || 'Anónimo']
    );

    res.status(201).json({
      ...result.rows[0],
      message: '¡Gracias por tu comentario! Será revisado por nuestro equipo.'
    });
  } catch (err) {
    console.error('Error creando comentario:', err);
    res.status(500).json({ error: 'Error al enviar comentario' });
  }
}

// GET /api/comments?product_id=x — comentarios aprobados
export async function getComments(req: Request, res: Response): Promise<void> {
  const { product_id } = req.query;

  try {
    let sql = `
      SELECT co.*, u.name AS user_name, u.avatar_url
      FROM comments co
      LEFT JOIN users u ON co.user_id = u.id
      WHERE co.approved = true
    `;
    const params: unknown[] = [];

    if (product_id) {
      sql += ' AND co.product_id = $1';
      params.push(product_id);
    }

    sql += ' ORDER BY co.created_at DESC';

    const result = await query(sql, params);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener comentarios' });
  }
}

// GET /api/comments/admin — todos los comentarios (admin)
export async function getAllComments(_req: Request, res: Response): Promise<void> {
  try {
    const result = await query(
      `SELECT co.*, u.name AS user_name, p.name AS product_name
       FROM comments co
       LEFT JOIN users u ON co.user_id = u.id
       LEFT JOIN products p ON co.product_id = p.id
       ORDER BY co.created_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener comentarios' });
  }
}

// PATCH /api/comments/:id — aprobar/rechazar (admin)
export async function moderateComment(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const { approved } = req.body;

  if (typeof approved !== 'boolean') {
    res.status(400).json({ error: '"approved" debe ser true o false' });
    return;
  }

  try {
    const result = await query(
      'UPDATE comments SET approved = $1 WHERE id = $2 RETURNING *',
      [approved, id]
    );

    if (!result.rows.length) {
      res.status(404).json({ error: 'Comentario no encontrado' });
      return;
    }

    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Error al moderar comentario' });
  }
}

// DELETE /api/comments/:id (admin)
export async function deleteComment(req: Request, res: Response): Promise<void> {
  try {
    await query('DELETE FROM comments WHERE id = $1', [req.params.id]);
    res.json({ message: 'Comentario eliminado' });
  } catch (err) {
    res.status(500).json({ error: 'Error al eliminar comentario' });
  }
}

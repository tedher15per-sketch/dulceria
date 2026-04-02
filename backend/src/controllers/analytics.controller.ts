import { Request, Response } from 'express';
import { query } from '../config/database.js';

// POST /api/analytics/pageview — registrar visita
export async function recordPageView(req: Request, res: Response): Promise<void> {
  const { page = '/' } = req.body;
  const ip = req.ip || req.socket.remoteAddress || '';
  const userAgent = req.headers['user-agent'] || '';

  try {
    await query(
      'INSERT INTO page_views (page, ip, user_agent) VALUES ($1, $2, $3)',
      [page, ip, userAgent]
    );
    res.status(201).json({ recorded: true });
  } catch {
    res.status(500).json({ error: 'Error al registrar visita' });
  }
}

// GET /api/analytics/summary — resumen para dashboard (admin)
export async function getAnalyticsSummary(_req: Request, res: Response): Promise<void> {
  try {
    const [
      totalVisits,
      todayVisits,
      weekVisits,
      topPages,
      dailyVisits,
      topProducts,
      orderStats,
      recentOrders
    ] = await Promise.all([
      query('SELECT COUNT(*) as total FROM page_views'),
      query("SELECT COUNT(*) as total FROM page_views WHERE created_at >= CURRENT_DATE"),
      query("SELECT COUNT(*) as total FROM page_views WHERE created_at >= CURRENT_DATE - INTERVAL '7 days'"),
      query(`SELECT page, COUNT(*) as visits FROM page_views GROUP BY page ORDER BY visits DESC LIMIT 5`),
      query(`
        SELECT DATE(created_at) as date, COUNT(*) as visits
        FROM page_views
        WHERE created_at >= CURRENT_DATE - INTERVAL '30 days'
        GROUP BY DATE(created_at)
        ORDER BY date
      `),
      query(`
        SELECT p.name, p.views, p.price, p.stock
        FROM products p
        WHERE p.is_active = true
        ORDER BY p.views DESC LIMIT 5
      `),
      query(`
        SELECT
          COUNT(*) FILTER (WHERE status = 'pending') as pending,
          COUNT(*) FILTER (WHERE status = 'ready') as ready,
          COUNT(*) FILTER (WHERE status = 'delivered') as delivered,
          COALESCE(SUM(total) FILTER (WHERE DATE(created_at) = CURRENT_DATE), 0) as today_sales,
          COALESCE(SUM(total) FILTER (WHERE created_at >= DATE_TRUNC('month', CURRENT_DATE)), 0) as month_sales,
          COUNT(*) FILTER (WHERE DATE(created_at) = CURRENT_DATE) as today_orders
        FROM orders
      `),
      query(`
        SELECT o.id, o.customer_name, o.total, o.status, o.created_at
        FROM orders o ORDER BY o.created_at DESC LIMIT 5
      `)
    ]);

    const [lowStockProducts, totalProducts, totalUsers] = await Promise.all([
      query('SELECT COUNT(*) as total FROM products WHERE stock <= low_stock_at AND is_active = true'),
      query('SELECT COUNT(*) as total FROM products WHERE is_active = true'),
      query('SELECT COUNT(*) as total FROM users WHERE role = \'customer\'')
    ]);

    res.json({
      visits: {
        total: parseInt(totalVisits.rows[0].total),
        today: parseInt(todayVisits.rows[0].total),
        week: parseInt(weekVisits.rows[0].total),
        topPages: topPages.rows,
        daily: dailyVisits.rows,
      },
      products: {
        total: parseInt(totalProducts.rows[0].total),
        lowStock: parseInt(lowStockProducts.rows[0].total),
        topViewed: topProducts.rows,
      },
      orders: {
        ...orderStats.rows[0],
        recent: recentOrders.rows,
      },
      users: {
        total: parseInt(totalUsers.rows[0].total),
      }
    });
  } catch (err) {
    console.error('Error obteniendo analíticas:', err);
    res.status(500).json({ error: 'Error al obtener analíticas' });
  }
}

// GET /api/analytics/alerts-config (admin)
export async function getAlertsConfig(_req: Request, res: Response): Promise<void> {
  try {
    const result = await query('SELECT * FROM alert_config WHERE id = 1');
    res.json(result.rows[0] || {});
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener configuración' });
  }
}

// PUT /api/analytics/alerts-config (admin)
export async function updateAlertsConfig(req: Request, res: Response): Promise<void> {
  const { whatsapp_number, email, low_stock_threshold, whatsapp_enabled, email_enabled } = req.body;

  try {
    const result = await query(
      `INSERT INTO alert_config (id, whatsapp_number, email, low_stock_threshold, whatsapp_enabled, email_enabled)
       VALUES (1, $1, $2, $3, $4, $5)
       ON CONFLICT (id) DO UPDATE SET
         whatsapp_number = EXCLUDED.whatsapp_number,
         email = EXCLUDED.email,
         low_stock_threshold = EXCLUDED.low_stock_threshold,
         whatsapp_enabled = EXCLUDED.whatsapp_enabled,
         email_enabled = EXCLUDED.email_enabled,
         updated_at = NOW()
       RETURNING *`,
      [whatsapp_number, email, low_stock_threshold || 10, whatsapp_enabled || false, email_enabled || false]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Error guardando config:', err);
    res.status(500).json({ error: 'Error al guardar configuración' });
  }
}

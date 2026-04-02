import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { testConnection } from './config/database.js';
import authRoutes from './routes/auth.routes.js';
import productRoutes from './routes/products.routes.js';
import orderRoutes from './routes/orders.routes.js';
import commentRoutes from './routes/comments.routes.js';
import analyticsRoutes from './routes/analytics.routes.js';

dotenv.config();

const app = express();
const PORT = parseInt(process.env.PORT || '3001');

// ── Middlewares ──
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:4200',
  credentials: true,
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ── Logging básico ──
app.use((req, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// ── Rutas de la API ──
app.use('/api/auth',      authRoutes);
app.use('/api/products',  productRoutes);
app.use('/api/orders',    orderRoutes);
app.use('/api/comments',  commentRoutes);
app.use('/api/analytics', analyticsRoutes);

// ── Health check ──
app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    app: 'La Casa de los Dulces API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// ── 404 handler ──
app.use((_req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' });
});

// ── Error handler global ──
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('❌ Error no manejado:', err);
  res.status(500).json({ error: 'Error interno del servidor' });
});

// ── Arrancar servidor ──
async function bootstrap() {
  const dbOk = await testConnection();

  if (!dbOk) {
    console.warn('⚠️  Continuando sin base de datos. Configura el .env con tus datos de PostgreSQL.');
  }

  app.listen(PORT, () => {
    console.log('');
    console.log('🍬 ================================');
    console.log('   La Casa de los Dulces — API');
    console.log('🍬 ================================');
    console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
    console.log(`🔗 Health check: http://localhost:${PORT}/health`);
    console.log(`📊 Frontend: ${process.env.FRONTEND_URL || 'http://localhost:4200'}`);
    console.log('');
  });
}

bootstrap();

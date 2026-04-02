-- ================================================================
-- La Casa de los Dulces — Schema PostgreSQL
-- ================================================================
-- Ejecutar: psql -U postgres -d dulceria -f schema.sql

-- Crear base de datos (si no existe, ejecutar esto primero manualmente)
-- CREATE DATABASE dulceria;

-- ── Extensiones ──
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── Tabla de usuarios ──
CREATE TABLE IF NOT EXISTS users (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(120) NOT NULL,
  email       VARCHAR(255) UNIQUE NOT NULL,
  password    VARCHAR(255) NOT NULL,
  role        VARCHAR(20) NOT NULL DEFAULT 'customer' CHECK (role IN ('customer','admin')),
  avatar_url  TEXT,
  phone       VARCHAR(30),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Tabla de categorías ──
CREATE TABLE IF NOT EXISTS categories (
  id    SERIAL PRIMARY KEY,
  name  VARCHAR(80) NOT NULL UNIQUE,
  slug  VARCHAR(80) NOT NULL UNIQUE,
  icon  VARCHAR(80)
);

INSERT INTO categories (name, slug, icon) VALUES
  ('Paletas', 'paletas', '🍭'),
  ('Gomitas', 'gomitas', '🐻'),
  ('Chocolates', 'chocolates', '🍫'),
  ('Dulces Tradicionales', 'tradicionales', '🍮'),
  ('Caramelos', 'caramelos', '🍬'),
  ('Sin Azúcar', 'sin-azucar', '💚')
ON CONFLICT DO NOTHING;

-- ── Tabla de productos ──
CREATE TABLE IF NOT EXISTS products (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(200) NOT NULL,
  description   TEXT,
  price         NUMERIC(10,2) NOT NULL CHECK (price >= 0),
  stock         INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  category_id   INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  image_url     TEXT,
  is_featured   BOOLEAN NOT NULL DEFAULT false,
  is_active     BOOLEAN NOT NULL DEFAULT true,
  low_stock_at  INTEGER DEFAULT 10,
  views         INTEGER NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Tabla de pedidos ──
CREATE TABLE IF NOT EXISTS orders (
  id              SERIAL PRIMARY KEY,
  user_id         INTEGER REFERENCES users(id) ON DELETE SET NULL,
  status          VARCHAR(30) NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending','ready','delivered','cancelled')),
  total           NUMERIC(10,2) NOT NULL DEFAULT 0,
  pickup_time     TIMESTAMPTZ,
  customer_name   VARCHAR(120),
  customer_phone  VARCHAR(30),
  notes           TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Tabla de items del pedido ──
CREATE TABLE IF NOT EXISTS order_items (
  id          SERIAL PRIMARY KEY,
  order_id    INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id  INTEGER REFERENCES products(id) ON DELETE SET NULL,
  quantity    INTEGER NOT NULL CHECK (quantity > 0),
  unit_price  NUMERIC(10,2) NOT NULL,
  product_name VARCHAR(200)  -- snapshot del nombre al momento del pedido
);

-- ── Tabla de comentarios ──
CREATE TABLE IF NOT EXISTS comments (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER REFERENCES users(id) ON DELETE SET NULL,
  product_id  INTEGER REFERENCES products(id) ON DELETE CASCADE,
  rating      INTEGER CHECK (rating BETWEEN 1 AND 5),
  text        TEXT NOT NULL,
  approved    BOOLEAN NOT NULL DEFAULT false,
  author_name VARCHAR(120),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Tabla de visitas (analytics) ──
CREATE TABLE IF NOT EXISTS page_views (
  id          SERIAL PRIMARY KEY,
  page        VARCHAR(255) NOT NULL DEFAULT '/',
  user_id     INTEGER REFERENCES users(id) ON DELETE SET NULL,
  ip          VARCHAR(50),
  user_agent  TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Tabla de configuración de alertas ──
CREATE TABLE IF NOT EXISTS alert_config (
  id                    SERIAL PRIMARY KEY,
  whatsapp_number       VARCHAR(30),
  email                 VARCHAR(255),
  low_stock_threshold   INTEGER NOT NULL DEFAULT 10,
  whatsapp_enabled      BOOLEAN NOT NULL DEFAULT false,
  email_enabled         BOOLEAN NOT NULL DEFAULT false,
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Insertar config por defecto
INSERT INTO alert_config (id, low_stock_threshold)
VALUES (1, 10)
ON CONFLICT DO NOTHING;

-- ── Función para updated_at automático ──
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ── Triggers updated_at ──
CREATE OR REPLACE TRIGGER users_updated_at
  BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE OR REPLACE TRIGGER products_updated_at
  BEFORE UPDATE ON products FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE OR REPLACE TRIGGER orders_updated_at
  BEFORE UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ── Datos de ejemplo ──
-- Usuario admin por defecto (contraseña: admin123)
INSERT INTO users (name, email, password, role) VALUES
  ('Administrador', 'admin@dulceria.com', '$2a$10$rBnlVwxMLDXr3dVlmEQAOuBlGbMDxmXD7iVSg.pMl5c6aYMrXLz3G', 'admin')
ON CONFLICT (email) DO NOTHING;

-- Productos de ejemplo
INSERT INTO products (name, description, price, stock, category_id, image_url, is_featured) VALUES
  ('Paleta de Tamarindo', 'Paleta artesanal de tamarindo con chile, sabor intenso y tradicional.', 10.00, 50, 1, 'https://picsum.photos/seed/paleta1/400/400', true),
  ('Gomitas Ositos', 'Bolsa de gomitas de colores surtidos, suaves y deliciosas.', 25.00, 120, 2, 'https://picsum.photos/seed/gomitas1/400/400', true),
  ('Chocolate Artesanal', 'Tablilla de chocolate oscuro con almendras. Producción local.', 45.00, 30, 3, 'https://picsum.photos/seed/choco1/400/400', true),
  ('Pepitas con Chile', 'Pepitas de calabaza con cobertura de chile y limón.', 15.00, 8, 4, 'https://picsum.photos/seed/pepitas1/400/400', false),
  ('Caramelo de Leche', 'Caramelos suaves de leche y vainilla, tradicionales.', 5.00, 200, 5, 'https://picsum.photos/seed/caramelo1/400/400', false),
  ('Paleta Pulparindo', 'Paleta de tamarindo con chile extra picante.', 8.00, 75, 1, 'https://picsum.photos/seed/pulpa1/400/400', true),
  ('Gomitas Día de Muertos', 'Gomitas temáticas con sabores de frutas tropicales.', 30.00, 40, 2, 'https://picsum.photos/seed/gomi2/400/400', false),
  ('Trufas de Chocolate', 'Trufas artesanales de chocolate belga con relleno de cajeta.', 60.00, 5, 3, 'https://picsum.photos/seed/trufa1/400/400', true)
ON CONFLICT DO NOTHING;

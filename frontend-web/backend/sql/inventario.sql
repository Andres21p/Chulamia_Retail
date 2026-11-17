-- =============================================================
-- Chulamía POS - Base de datos mínima para el módulo de INVENTARIO
-- Tablas que usa el backend en:
--   repositories/inventario.repository.ts  (existencias, movimientos_inventario)
--   repositories/productos.repository.ts   (productos, categorias)
-- Tablas de apoyo para llaves foráneas: sucursales, usuarios.
-- Script idempotente: no borra datos existentes.
-- =============================================================

CREATE DATABASE IF NOT EXISTS chulamia
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE chulamia;

-- ---------- Catálogos de apoyo ----------

CREATE TABLE IF NOT EXISTS sucursales (
  id        CHAR(36)     NOT NULL,
  nombre    VARCHAR(120) NOT NULL,
  activa    BOOLEAN      NOT NULL DEFAULT TRUE,
  PRIMARY KEY (id)
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS usuarios (
  id        CHAR(36)     NOT NULL,
  nombre    VARCHAR(120) NOT NULL,
  activo    BOOLEAN      NOT NULL DEFAULT TRUE,
  PRIMARY KEY (id)
) ENGINE = InnoDB;

-- ---------- Catálogo de productos ----------

CREATE TABLE IF NOT EXISTS categorias (
  id        CHAR(36)     NOT NULL,
  nombre    VARCHAR(120) NOT NULL,
  orden     INT          NOT NULL DEFAULT 0,
  activa    BOOLEAN      NOT NULL DEFAULT TRUE,
  PRIMARY KEY (id)
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS productos (
  id                  CHAR(36)       NOT NULL,
  categoria_id        CHAR(36)       NOT NULL,
  sku                 VARCHAR(40)    NOT NULL,
  codigo_barras       VARCHAR(50)    NULL,
  nombre              VARCHAR(200)   NOT NULL,
  tono                VARCHAR(80)    NULL,
  presentacion        VARCHAR(120)   NULL,
  precio_normal       DECIMAL(10,2)  NOT NULL,
  precio_promocional  DECIMAL(10,2)  NULL,
  stock_minimo        INT            NOT NULL DEFAULT 0,
  foto_url            VARCHAR(500)   NULL,
  estado              ENUM('por_exhibir','a_la_venta','descontinuado') NOT NULL DEFAULT 'por_exhibir',
  descontinuado_en    DATETIME       NULL,
  creado_en           DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en      DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_productos_sku (sku),
  UNIQUE KEY uq_productos_codigo_barras (codigo_barras),
  CONSTRAINT fk_productos_categoria
    FOREIGN KEY (categoria_id) REFERENCES categorias (id),
  CONSTRAINT chk_productos_precio_normal CHECK (precio_normal >= 0),
  CONSTRAINT chk_productos_precio_promo CHECK (precio_promocional IS NULL OR precio_promocional >= 0),
  CONSTRAINT chk_productos_stock_minimo CHECK (stock_minimo >= 0)
) ENGINE = InnoDB;

-- ---------- Inventario ----------

-- Existencia actual por producto y sucursal.
-- La clave compuesta permite el ON DUPLICATE KEY UPDATE del repositorio.
CREATE TABLE IF NOT EXISTS existencias (
  producto_id     CHAR(36)  NOT NULL,
  sucursal_id     CHAR(36)  NOT NULL,
  cantidad        INT       NOT NULL DEFAULT 0,
  actualizado_en  DATETIME  NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (producto_id, sucursal_id),
  CONSTRAINT fk_existencias_producto
    FOREIGN KEY (producto_id) REFERENCES productos (id),
  CONSTRAINT fk_existencias_sucursal
    FOREIGN KEY (sucursal_id) REFERENCES sucursales (id),
  CONSTRAINT chk_existencias_cantidad CHECK (cantidad >= 0)
) ENGINE = InnoDB;

-- Bitácora de movimientos. 'venta' se usa desde el módulo de ventas;
-- venta_id no tiene FK porque la tabla ventas no forma parte de esta BD mínima.
CREATE TABLE IF NOT EXISTS movimientos_inventario (
  id           CHAR(36)     NOT NULL,
  producto_id  CHAR(36)     NOT NULL,
  sucursal_id  CHAR(36)     NOT NULL,
  tipo         ENUM('entrada','venta','ajuste','merma') NOT NULL,
  cantidad     INT          NOT NULL,
  venta_id     CHAR(36)     NULL,
  usuario_id   CHAR(36)     NOT NULL,
  motivo       VARCHAR(255) NULL,
  creado_en    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_mov_producto_sucursal (producto_id, sucursal_id),
  CONSTRAINT fk_mov_producto
    FOREIGN KEY (producto_id) REFERENCES productos (id),
  CONSTRAINT fk_mov_sucursal
    FOREIGN KEY (sucursal_id) REFERENCES sucursales (id),
  CONSTRAINT fk_mov_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios (id),
  CONSTRAINT chk_mov_cantidad CHECK (cantidad <> 0)
) ENGINE = InnoDB;

-- =============================================================
-- Datos de arranque (INSERT IGNORE: no duplica si ya existen)
-- IDs fijos que usa el frontend en src/pages/inventario.tsx:
--   SUCURSAL_ID = 11111111-...   USUARIO_ID = 22222222-...
-- =============================================================

INSERT IGNORE INTO sucursales (id, nombre, activa) VALUES
  ('11111111-1111-1111-1111-111111111111', 'Chula VIP - Sucursal Centro Principal', TRUE);

INSERT IGNORE INTO usuarios (id, nombre, activo) VALUES
  ('22222222-2222-2222-2222-222222222222', 'Usuario de inventario (demo)', TRUE);

INSERT IGNORE INTO categorias (id, nombre, orden, activa) VALUES
  ('a0000000-0000-4000-8000-000000000001', 'Maquillaje y Cosméticos', 1, TRUE),
  ('a0000000-0000-4000-8000-000000000002', 'Cuidado de la Piel (Skincare)', 2, TRUE),
  ('a0000000-0000-4000-8000-000000000003', 'Bolsos y Accesorios', 3, TRUE),
  ('a0000000-0000-4000-8000-000000000004', 'Moda y Ropa Femenina', 4, TRUE);

INSERT IGNORE INTO productos (
  id, categoria_id, sku, codigo_barras, nombre, tono, presentacion,
  precio_normal, precio_promocional, stock_minimo, foto_url, estado
) VALUES
  ('b0000000-0000-4000-8000-000000000101', 'a0000000-0000-4000-8000-000000000001',
   'MAQ-LAB-001', '7509876543210', 'Labial Mate Terciopelo Larga Duración', 'Rojo Pasión 04',
   'Barra 4.5g', 350.00, 299.00, 8, NULL, 'a_la_venta'),
  ('b0000000-0000-4000-8000-000000000102', 'a0000000-0000-4000-8000-000000000001',
   'MAQ-BAS-002', '7509876543211', 'Base de Maquillaje Fluida Cobertura Total', 'Beige Warm 02',
   'Frasco Dosificador 30ml', 580.00, NULL, 5, NULL, 'a_la_venta'),
  ('b0000000-0000-4000-8000-000000000103', 'a0000000-0000-4000-8000-000000000002',
   'SKI-SER-003', '7509876543212', 'Sérum Iluminador con Vitamina C y Ácido Hialurónico', NULL,
   'Gotero 50ml', 720.00, 649.00, 6, NULL, 'a_la_venta'),
  ('b0000000-0000-4000-8000-000000000104', 'a0000000-0000-4000-8000-000000000003',
   'ACC-BOL-004', NULL, 'Bolso Crossbody de Piel Sintética con Cadena Dorada', 'Nude / Camel',
   'Pieza Individual', 890.00, NULL, 3, NULL, 'por_exhibir'),
  ('b0000000-0000-4000-8000-000000000105', 'a0000000-0000-4000-8000-000000000004',
   'ROP-VES-005', '7509876543214', 'Vestido Midi Camisero de Lino', 'Terracota',
   'Talla M', 1150.00, 980.00, 4, NULL, 'a_la_venta');

INSERT IGNORE INTO existencias (producto_id, sucursal_id, cantidad) VALUES
  ('b0000000-0000-4000-8000-000000000101', '11111111-1111-1111-1111-111111111111', 12),
  ('b0000000-0000-4000-8000-000000000102', '11111111-1111-1111-1111-111111111111', 3),
  ('b0000000-0000-4000-8000-000000000103', '11111111-1111-1111-1111-111111111111', 10),
  ('b0000000-0000-4000-8000-000000000104', '11111111-1111-1111-1111-111111111111', 0),
  ('b0000000-0000-4000-8000-000000000105', '11111111-1111-1111-1111-111111111111', 6);

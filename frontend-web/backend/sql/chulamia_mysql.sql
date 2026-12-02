CREATE DATABASE IF NOT EXISTS chulamia
  CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE chulamia;

CREATE TABLE sucursales (
  id CHAR(36) DEFAULT (UUID()) PRIMARY KEY,
  nombre VARCHAR(80) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE usuarios (
  id CHAR(36) DEFAULT (UUID()) PRIMARY KEY,
  sucursal_id CHAR(36),
  nombre VARCHAR(80) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  rol ENUM('admin', 'gerente', 'cajero') NOT NULL DEFAULT 'cajero',
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  ultimo_acceso DATETIME,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_usuarios_sucursal_id FOREIGN KEY (sucursal_id) REFERENCES sucursales(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE categorias (
  id CHAR(36) DEFAULT (UUID()) PRIMARY KEY,
  nombre VARCHAR(60) NOT NULL UNIQUE,
  orden SMALLINT NOT NULL DEFAULT 0,
  activa BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE productos (
  id CHAR(36) DEFAULT (UUID()) PRIMARY KEY,
  categoria_id CHAR(36) NOT NULL,
  sku VARCHAR(30) NOT NULL UNIQUE,
  codigo_barras VARCHAR(20) UNIQUE,
  nombre VARCHAR(120) NOT NULL,
  tono VARCHAR(80),
  presentacion VARCHAR(40),
  precio_costo DECIMAL(10,2) NOT NULL DEFAULT 0 CHECK (precio_costo >= 0),
  precio_normal DECIMAL(10,2) NOT NULL CHECK (precio_normal >= 0),
  precio_promocional DECIMAL(10,2),
  stock_minimo INT NOT NULL DEFAULT 0,
  stock_maximo INT,  -- NULL = sin limite; arriba de este valor se avisa sobrestock
  foto_url TEXT,
  estado ENUM('por_exhibir', 'a_la_venta', 'descontinuado') NOT NULL DEFAULT 'por_exhibir',
  descontinuado_en DATETIME,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CHECK (precio_promocional < precio_normal),
  CONSTRAINT fk_productos_categoria_id FOREIGN KEY (categoria_id) REFERENCES categorias(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE existencias (
  producto_id CHAR(36),
  sucursal_id CHAR(36),
  cantidad INT NOT NULL DEFAULT 0 CHECK (cantidad >= 0),
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (producto_id, sucursal_id),
  CONSTRAINT fk_existencias_producto_id FOREIGN KEY (producto_id) REFERENCES productos(id),
  CONSTRAINT fk_existencias_sucursal_id FOREIGN KEY (sucursal_id) REFERENCES sucursales(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE promociones (
  id CHAR(36) DEFAULT (UUID()) PRIMARY KEY,
  nombre VARCHAR(80) NOT NULL,
  tipo ENUM('porcentaje', 'monto_fijo') NOT NULL,
  valor DECIMAL(10,2) NOT NULL,
  producto_id CHAR(36),
  categoria_id CHAR(36),
  inicia_en DATE,
  termina_en DATE,
  activa BOOLEAN NOT NULL DEFAULT TRUE,
  CHECK (producto_id IS NOT NULL OR categoria_id IS NOT NULL),
  CONSTRAINT fk_promociones_producto_id FOREIGN KEY (producto_id) REFERENCES productos(id),
  CONSTRAINT fk_promociones_categoria_id FOREIGN KEY (categoria_id) REFERENCES categorias(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE turnos (
  id CHAR(36) DEFAULT (UUID()) PRIMARY KEY,
  sucursal_id CHAR(36) NOT NULL,
  usuario_id CHAR(36) NOT NULL,
  nombre VARCHAR(30) NOT NULL,
  fondo_inicial DECIMAL(10,2) NOT NULL DEFAULT 0,
  estado ENUM('abierto', 'cerrado') NOT NULL DEFAULT 'abierto',
  abierto_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  cerrado_en DATETIME,
  sucursal_abierta_id CHAR(36) GENERATED ALWAYS AS (IF(estado = 'abierto', sucursal_id, NULL)) STORED,
  UNIQUE KEY uq_turno_abierto_por_sucursal (sucursal_abierta_id),
  CONSTRAINT fk_turnos_sucursal_id FOREIGN KEY (sucursal_id) REFERENCES sucursales(id),
  CONSTRAINT fk_turnos_usuario_id FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE cierres_caja (
  id CHAR(36) DEFAULT (UUID()) PRIMARY KEY,
  turno_id CHAR(36) NOT NULL UNIQUE,
  usuario_id CHAR(36) NOT NULL,
  total_efectivo DECIMAL(12,2) NOT NULL,
  total_tarjeta DECIMAL(12,2) NOT NULL,
  total_transferencia DECIMAL(12,2) NOT NULL,
  total_turno DECIMAL(12,2) GENERATED ALWAYS AS (total_efectivo + total_tarjeta + total_transferencia) STORED,
  efectivo_esperado DECIMAL(12,2) NOT NULL,
  efectivo_contado DECIMAL(12,2) NOT NULL,
  diferencia DECIMAL(12,2) GENERATED ALWAYS AS (efectivo_contado - efectivo_esperado) STORED,
  notas TEXT,
  cerrado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_cierres_caja_turno_id FOREIGN KEY (turno_id) REFERENCES turnos(id),
  CONSTRAINT fk_cierres_caja_usuario_id FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE ventas (
  id CHAR(36) DEFAULT (UUID()) PRIMARY KEY,
  folio VARCHAR(20) NOT NULL,
  sucursal_id CHAR(36) NOT NULL,
  turno_id CHAR(36) NOT NULL,
  cajero_id CHAR(36) NOT NULL,
  estado ENUM('abierta', 'suspendida', 'completada', 'cancelada') NOT NULL DEFAULT 'abierta',
  subtotal DECIMAL(12,2) NOT NULL,
  descuento_promos DECIMAL(12,2) NOT NULL DEFAULT 0,
  iva DECIMAL(12,2) NOT NULL,
  total DECIMAL(12,2) NOT NULL,
  creada_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completada_en DATETIME,
  UNIQUE (sucursal_id, folio),
  CONSTRAINT fk_ventas_sucursal_id FOREIGN KEY (sucursal_id) REFERENCES sucursales(id),
  CONSTRAINT fk_ventas_turno_id FOREIGN KEY (turno_id) REFERENCES turnos(id),
  CONSTRAINT fk_ventas_cajero_id FOREIGN KEY (cajero_id) REFERENCES usuarios(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE venta_items (
  id CHAR(36) DEFAULT (UUID()) PRIMARY KEY,
  venta_id CHAR(36) NOT NULL,
  producto_id CHAR(36) NOT NULL,
  promocion_id CHAR(36),
  cantidad INT NOT NULL CHECK (cantidad > 0),
  precio_unitario DECIMAL(10,2) NOT NULL,
  descuento DECIMAL(10,2) NOT NULL DEFAULT 0,
  total_linea DECIMAL(12,2) NOT NULL,
  CONSTRAINT fk_venta_items_venta_id FOREIGN KEY (venta_id) REFERENCES ventas(id) ON DELETE CASCADE,
  CONSTRAINT fk_venta_items_producto_id FOREIGN KEY (producto_id) REFERENCES productos(id),
  CONSTRAINT fk_venta_items_promocion_id FOREIGN KEY (promocion_id) REFERENCES promociones(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE pagos (
  id CHAR(36) DEFAULT (UUID()) PRIMARY KEY,
  venta_id CHAR(36) NOT NULL,
  metodo ENUM('efectivo', 'tarjeta', 'transferencia_qr') NOT NULL,
  monto DECIMAL(12,2) NOT NULL CHECK (monto > 0),
  referencia VARCHAR(60),
  recibido DECIMAL(12,2),
  cambio DECIMAL(12,2),
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_pagos_venta_id FOREIGN KEY (venta_id) REFERENCES ventas(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE impresoras (
  id CHAR(36) DEFAULT (UUID()) PRIMARY KEY,
  sucursal_id CHAR(36) NOT NULL,
  nombre VARCHAR(80) NOT NULL,
  conexion ENUM('usb', 'red', 'bluetooth') NOT NULL,
  dpi SMALLINT NOT NULL DEFAULT 300,
  activa BOOLEAN NOT NULL DEFAULT TRUE,
  CONSTRAINT fk_impresoras_sucursal_id FOREIGN KEY (sucursal_id) REFERENCES sucursales(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE plantillas_etiqueta (
  id CHAR(36) DEFAULT (UUID()) PRIMARY KEY,
  nombre VARCHAR(80) NOT NULL,
  tipo_rollo VARCHAR(80) NOT NULL,
  ancho_mm DECIMAL(5,1) NOT NULL DEFAULT 50,
  alto_mm DECIMAL(5,1) NOT NULL DEFAULT 30,
  margen_mm DECIMAL(4,1) NOT NULL DEFAULT 1.5,
  simbologia VARCHAR(30) NOT NULL DEFAULT 'Code 128',
  orientacion ENUM('apaisada', 'vertical') NOT NULL DEFAULT 'apaisada',
  perfil_termico VARCHAR(40),
  elementos JSON NOT NULL DEFAULT (JSON_OBJECT()),
  creada_por CHAR(36),
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_plantillas_etiqueta_creada_por FOREIGN KEY (creada_por) REFERENCES usuarios(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE trabajos_etiquetas (
  id CHAR(36) DEFAULT (UUID()) PRIMARY KEY,
  plantilla_id CHAR(36) NOT NULL,
  impresora_id CHAR(36) NOT NULL,
  usuario_id CHAR(36) NOT NULL,
  origen ENUM('manual', 'catalogo', 'archivo') NOT NULL,
  archivo_origen VARCHAR(200),
  estado ENUM('en_cola', 'impreso', 'error') NOT NULL DEFAULT 'en_cola',
  total_etiquetas INT NOT NULL,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  impreso_en DATETIME,
  CONSTRAINT fk_trabajos_etiquetas_plantilla_id FOREIGN KEY (plantilla_id) REFERENCES plantillas_etiqueta(id),
  CONSTRAINT fk_trabajos_etiquetas_impresora_id FOREIGN KEY (impresora_id) REFERENCES impresoras(id),
  CONSTRAINT fk_trabajos_etiquetas_usuario_id FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE trabajo_etiqueta_items (
  id CHAR(36) DEFAULT (UUID()) PRIMARY KEY,
  trabajo_id CHAR(36) NOT NULL,
  producto_id CHAR(36) NOT NULL,
  cantidad INT NOT NULL CHECK (cantidad > 0),
  CONSTRAINT fk_trabajo_etiqueta_items_trabajo_id FOREIGN KEY (trabajo_id) REFERENCES trabajos_etiquetas(id) ON DELETE CASCADE,
  CONSTRAINT fk_trabajo_etiqueta_items_producto_id FOREIGN KEY (producto_id) REFERENCES productos(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE auditoria (
  id CHAR(36) DEFAULT (UUID()) PRIMARY KEY,
  usuario_id CHAR(36),
  accion VARCHAR(40) NOT NULL,
  entidad VARCHAR(40) NOT NULL,
  entidad_id CHAR(36),
  antes JSON,
  despues JSON,
  ip VARCHAR(45),
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_auditoria_usuario_id FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE movimientos_inventario (
  id CHAR(36) DEFAULT (UUID()) PRIMARY KEY,
  producto_id CHAR(36) NOT NULL,
  sucursal_id CHAR(36) NOT NULL,
  tipo ENUM('entrada', 'venta', 'ajuste', 'merma') NOT NULL,
  cantidad INT NOT NULL CHECK (cantidad <> 0),
  venta_id CHAR(36),
  usuario_id CHAR(36) NOT NULL,
  motivo TEXT,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_movimientos_inventario_producto_id FOREIGN KEY (producto_id) REFERENCES productos(id),
  CONSTRAINT fk_movimientos_inventario_sucursal_id FOREIGN KEY (sucursal_id) REFERENCES sucursales(id),
  CONSTRAINT fk_movimientos_inventario_venta_id FOREIGN KEY (venta_id) REFERENCES ventas(id),
  CONSTRAINT fk_movimientos_inventario_usuario_id FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE INDEX idx_productos_categoria ON productos (categoria_id, estado);
CREATE INDEX idx_existencias_sucursal ON existencias (sucursal_id, producto_id);
CREATE INDEX idx_mov_producto_fecha ON movimientos_inventario (producto_id, creado_en DESC);
CREATE INDEX idx_ventas_historial ON ventas (sucursal_id, creada_en DESC);
CREATE INDEX idx_ventas_turno ON ventas (turno_id, estado);
CREATE INDEX idx_venta_items_venta ON venta_items (venta_id);
CREATE INDEX idx_pagos_venta ON pagos (venta_id);
CREATE INDEX idx_auditoria_entidad ON auditoria (entidad, entidad_id, creado_en DESC);

-- ============================================================
-- ACTUALIZACION 2026-11-28: stock maximo por producto
-- Solo si YA tienes la base creada con una version anterior de
-- este script, ejecuta esta linea (en una base nueva no hace falta,
-- la columna ya viene en CREATE TABLE productos):
--
-- ALTER TABLE productos ADD COLUMN stock_maximo INT NULL AFTER stock_minimo;
-- ============================================================

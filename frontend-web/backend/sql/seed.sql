-- =============================================================
-- Chulamía POS - Datos de arranque
-- Esquema: chulamia_mysql.sql
--
-- Solo incluye lo que NO se puede crear desde la app:
--   sucursales y usuarios.
-- Además, una impresora de ejemplo por sucursal (se cambia desde Etiquetas > Impresoras).
-- Categorías, productos y existencias se dan de alta desde la app.
--
-- Se puede ejecutar varias veces: si el registro ya existe, lo actualiza.
-- =============================================================

USE chulamia;

-- ---------- Sucursales ----------

INSERT INTO sucursales (id, nombre) VALUES
  ('00000000-0000-0000-0000-000000000001', 'Plaza La Luna'),
  ('00000000-0000-0000-0000-000000000002', 'Mundo Maya')
ON DUPLICATE KEY UPDATE nombre = VALUES(nombre);

-- ---------- Usuarios ----------
-- Contraseña temporal de desarrollo compartida por los tres (bcrypt, costo 12).
-- Pídela al equipo; no se escribe aquí porque este archivo se sube al repositorio.
-- Cámbiala antes de usar el sistema en la tienda.

INSERT INTO usuarios (id, sucursal_id, nombre, email, password_hash, rol, activo) VALUES
  ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001',
   'Fernanda', 'Fer@retail.com',
   '$2b$12$eKYQla8k3vOfhj1Fu9KjWO/ec1x/8snrMnKg5sGF6D/IB5Bw6zi1W', 'admin', TRUE),
  ('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001',
   'Gerardo', 'Gera@retail.com',
   '$2b$12$q1vdVmG3GjOYExIvtdGUFe48/tHsh7lbDm4UeATJyHhDKcSjpRoE2', 'gerente', TRUE),
  ('00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001',
   'Soto', 'Soto@retail.com',
   '$2b$12$sl2VZ60IAbCUVCidD0cQPOg3uX4WkmNcy7EKtzV.pt2TdTXjJtITC', 'cajero', TRUE)
ON DUPLICATE KEY UPDATE
  sucursal_id   = VALUES(sucursal_id),
  nombre        = VALUES(nombre),
  email         = VALUES(email),
  password_hash = VALUES(password_hash),
  rol           = VALUES(rol),
  activo        = VALUES(activo);

-- ---------- Impresoras de etiquetas (ejemplo, una por sucursal) ----------
-- Solo se insertan si no existen: si ya se cambiaron desde la app,
-- volver a ejecutar este script NO las regresa a los valores de ejemplo.

INSERT INTO impresoras (id, sucursal_id, nombre, conexion, dpi, activa) VALUES
  ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001',
   'Zebra ZD421 (ejemplo)', 'usb', 203, TRUE),
  ('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000002',
   'Zebra ZD421 (ejemplo)', 'usb', 203, TRUE)
ON DUPLICATE KEY UPDATE id = id;

-- ---------- Plantilla de etiqueta estándar del negocio ----------
-- Etiqueta de pie (25 x 50 mm):
--   * Nombre del producto en mayúsculas, girado 90°, a lo largo del borde derecho.
--   * Código de barras girado 90° al centro, con su número a la izquierda.
--   * Precio derecho (sin girar), en negrita, en la parte de abajo.
-- Medidas y posiciones se ajustan desde Etiquetas > Diseñador de plantillas.
-- Solo se inserta si no existe, para no pisar cambios hechos desde la app.

INSERT INTO plantillas_etiqueta (
  id, nombre, tipo_rollo, ancho_mm, alto_mm, margen_mm,
  simbologia, orientacion, perfil_termico, elementos, creada_por
) VALUES (
  '00000000-0000-0000-0000-000000000001',
  'Estándar Chulamía', 'Térmico Directo 25x50mm', 25.0, 50.0, 1.0,
  'Code 128', 'vertical', 'Estándar 203 dpi',
  CAST('[
    {"id":"nombre","tipo":"nombre_producto","xMm":19.5,"yMm":1.5,"anchoMm":4.5,"altoMm":47,"rotacion":90,
     "tamanioFuente":10,"negrita":false,"mayusculas":true,"alineacion":"izquierda"},
    {"id":"codigo","tipo":"codigo_barras","xMm":2,"yMm":4,"anchoMm":13.5,"altoMm":37.5,"rotacion":90,
     "tamanioFuente":8,"mostrarTextoCodigo":true},
    {"id":"precio","tipo":"precio","xMm":3,"yMm":43,"anchoMm":17,"altoMm":6,"rotacion":0,
     "tamanioFuente":15,"negrita":true,"alineacion":"centro"}
  ]' AS JSON),
  '00000000-0000-0000-0000-000000000001'
)
ON DUPLICATE KEY UPDATE id = id;

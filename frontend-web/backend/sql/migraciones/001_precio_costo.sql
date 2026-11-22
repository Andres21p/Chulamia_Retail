-- =============================================================
-- Migración 001: precio de costo en productos
--
-- * precio_costo: lo que le cuesta el producto al negocio.
-- * precio_normal: se mantiene como PRECIO DE VENTA (solo cambia la etiqueta en pantalla).
-- * precio_promocional: se conserva sin uso; por ahora no hay promociones.
--
-- Ejecutar UNA sola vez sobre una base creada con chulamia_mysql.sql.
-- (chulamia_mysql.sql ya incluye esta columna para instalaciones nuevas.)
-- =============================================================

USE chulamia;

ALTER TABLE productos
  ADD COLUMN precio_costo DECIMAL(10,2) NOT NULL DEFAULT 0
    CHECK (precio_costo >= 0)
    AFTER presentacion;

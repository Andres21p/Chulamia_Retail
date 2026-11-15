import { randomUUID } from "node:crypto";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { pool } from "../config/database.ts";
import type { NuevaVentaCompleta } from "../types/venta.ts";
import { AppError } from "../middlewares/error.middleware.ts";

export async function registrarVentaCompleta(
  datos: NuevaVentaCompleta,
): Promise<{ venta_id: string; folio: string }> {
  const conexion = await pool.getConnection();

  try {
    await conexion.beginTransaction();

    const ventaId = randomUUID();

    // 1. Insertar cabecera de venta como 'completada'
    await conexion.execute<ResultSetHeader>(
      `INSERT INTO ventas (
        id, folio, sucursal_id, turno_id, cajero_id, estado,
        subtotal, descuento_promos, iva, total, completada_en
      ) VALUES (?, ?, ?, ?, ?, 'completada', ?, ?, ?, ?, NOW())`,
      [
        ventaId,
        datos.folio,
        datos.sucursal_id,
        datos.turno_id,
        datos.cajero_id,
        datos.subtotal,
        datos.descuento_promos ?? 0,
        datos.iva,
        datos.total,
      ],
    );

    // 2. Procesar cada producto vendido, descontar existencia y registrar movimiento
    for (const item of datos.items) {
      const [filasStock] = await conexion.execute<RowDataPacket[]>(
        `SELECT cantidad FROM existencias
         WHERE producto_id = ? AND sucursal_id = ? FOR UPDATE`,
        [item.producto_id, datos.sucursal_id],
      );

      const disponible = filasStock[0] ? Number(filasStock[0].cantidad) : 0;
      if (disponible < item.cantidad) {
        throw new AppError(
          409,
          `Existencia insuficiente para el producto ${item.producto_id} (disponible: ${disponible}).`,
        );
      }

      const descuentoLinea = item.descuento ?? 0;
      const totalLinea = item.precio_unitario * item.cantidad - descuentoLinea;

      await conexion.execute<ResultSetHeader>(
        `INSERT INTO venta_items (
          id, venta_id, producto_id, promocion_id, cantidad,
          precio_unitario, descuento, total_linea
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          randomUUID(),
          ventaId,
          item.producto_id,
          item.promocion_id ?? null,
          item.cantidad,
          item.precio_unitario,
          descuentoLinea,
          totalLinea,
        ],
      );

      await conexion.execute<ResultSetHeader>(
        `UPDATE existencias
         SET cantidad = cantidad - ?
         WHERE producto_id = ? AND sucursal_id = ?`,
        [item.cantidad, item.producto_id, datos.sucursal_id],
      );

      await conexion.execute<ResultSetHeader>(
        `INSERT INTO movimientos_inventario (
          id, producto_id, sucursal_id, tipo, cantidad, venta_id, usuario_id, motivo
        ) VALUES (?, ?, ?, 'venta', ?, ?, ?, ?)`,
        [
          randomUUID(),
          item.producto_id,
          datos.sucursal_id,
          -item.cantidad,
          ventaId,
          datos.cajero_id,
          `Venta folio ${datos.folio}`,
        ],
      );
    }

    // 3. Registrar métodos de pago
    for (const pago of datos.pagos) {
      await conexion.execute<ResultSetHeader>(
        `INSERT INTO pagos (
          id, venta_id, metodo, monto, referencia, recibido, cambio
        ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          randomUUID(),
          ventaId,
          pago.metodo,
          pago.monto,
          pago.referencia ?? null,
          pago.recibido ?? null,
          pago.cambio ?? null,
        ],
      );
    }

    await conexion.commit();
    return { venta_id: ventaId, folio: datos.folio };
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    conexion.release();
  }
}
import { randomUUID } from "node:crypto";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { pool } from "../config/database.ts";
import type {
  ExistenciaSucursal,
  NuevoMovimientoInventario,
} from "../types/inventario.ts";
import { AppError } from "../middlewares/error.middleware.ts";

type ExistenciaRow = ExistenciaSucursal & RowDataPacket;

export async function listarExistenciasPorSucursal(
  sucursalId: string,
  soloBajoStock = false,
): Promise<ExistenciaSucursal[]> {
  let sql = `
    SELECT
      p.id AS producto_id,
      ? AS sucursal_id,
      p.sku,
      p.nombre AS producto_nombre,
      p.tono,
      p.precio_normal,
      p.stock_minimo,
      COALESCE(e.cantidad, 0) AS cantidad,
      e.actualizado_en
    FROM productos p
    LEFT JOIN existencias e
      ON e.producto_id = p.id AND e.sucursal_id = ?
    WHERE p.estado <> 'descontinuado'
  `;

  if (soloBajoStock) {
    sql += " AND COALESCE(e.cantidad, 0) <= p.stock_minimo";
  }

  sql += " ORDER BY p.nombre ASC";

  const [rows] = await pool.execute<ExistenciaRow[]>(sql, [sucursalId, sucursalId]);
  return rows;
}

export async function registrarMovimientoConTransaccion(
  datos: NuevoMovimientoInventario,
): Promise<{ movimiento_id: string; cantidad_actual: number }> {
  const conexion = await pool.getConnection();

  try {
    await conexion.beginTransaction();

    // 1. Bloqueamos la fila de existencia si ya existe
    const [filas] = await conexion.execute<RowDataPacket[]>(
      `SELECT cantidad FROM existencias
       WHERE producto_id = ? AND sucursal_id = ? FOR UPDATE`,
      [datos.producto_id, datos.sucursal_id],
    );

    const stockActual = filas[0] ? Number(filas[0].cantidad) : 0;
    const nuevoStock = stockActual + datos.cantidad;

    if (nuevoStock < 0) {
      throw new AppError(
        409,
        `Stock insuficiente. Existencia actual: ${stockActual}, cambio solicitado: ${datos.cantidad}.`,
      );
    }

    // 2. Insertamos o actualizamos en existencias
    await conexion.execute<ResultSetHeader>(
      `INSERT INTO existencias (producto_id, sucursal_id, cantidad)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE cantidad = VALUES(cantidad)`,
      [datos.producto_id, datos.sucursal_id, nuevoStock],
    );

    // 3. Registramos la bitácora en movimientos_inventario
    const movimientoId = randomUUID();
    await conexion.execute<ResultSetHeader>(
      `INSERT INTO movimientos_inventario
       (id, producto_id, sucursal_id, tipo, cantidad, usuario_id, motivo)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        movimientoId,
        datos.producto_id,
        datos.sucursal_id,
        datos.tipo,
        datos.cantidad,
        datos.usuario_id,
        datos.motivo ?? null,
      ],
    );

    await conexion.commit();
    return { movimiento_id: movimientoId, cantidad_actual: nuevoStock };
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    conexion.release();
  }
}
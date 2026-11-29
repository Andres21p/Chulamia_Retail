import { randomUUID } from "node:crypto";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import type { PoolConnection } from "mysql2/promise";
import { pool } from "../config/database.ts";
import type {
  ExistenciaSucursal,
  NuevoMovimientoInventario,
} from "../types/inventario.ts";
import { AppError } from "../middlewares/error.middleware.ts";

type ExistenciaRow = ExistenciaSucursal & RowDataPacket;

// El proveedor de una entrada se guarda al inicio del motivo: "Proveedor: X | motivo"
const PREFIJO_PROVEEDOR = "Proveedor: ";

function normalizar(texto: string): string {
  return texto.trim().toLowerCase().replace(/\s+/g, " ");
}

async function buscarUltimoProveedor(
  conexion: PoolConnection,
  productoId: string,
): Promise<string | null> {
  const [filas] = await conexion.execute<RowDataPacket[]>(
    `SELECT motivo FROM movimientos_inventario
     WHERE producto_id = ? AND tipo = 'entrada' AND motivo LIKE 'Proveedor: %'
     ORDER BY creado_en DESC LIMIT 1`,
    [productoId],
  );
  const motivo = filas[0]?.motivo as string | undefined;
  if (!motivo) return null;
  const [nombre = ""] = motivo.slice(PREFIJO_PROVEEDOR.length).split(" | ");
  return nombre.trim() || null;
}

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
      p.stock_maximo,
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

    // Entrada de un proveedor distinto al de la última entrada del producto:
    // se avisa y solo se registra si el usuario lo confirma.
    const proveedor = datos.proveedor?.trim() || null;
    if (datos.tipo === "entrada" && proveedor && !datos.confirmar_proveedor) {
      const ultimoProveedor = await buscarUltimoProveedor(conexion, datos.producto_id);
      if (ultimoProveedor && normalizar(ultimoProveedor) !== normalizar(proveedor)) {
        throw new AppError(
          409,
          `La última entrada de este producto fue del proveedor "${ultimoProveedor}" y esta es de "${proveedor}".`,
          { codigo: "PROVEEDOR_DISTINTO", ultimo_proveedor: ultimoProveedor, proveedor },
        );
      }
    }

    // Sobrestock: el movimiento dejaría la existencia por encima del máximo del producto
    if (datos.cantidad > 0 && !datos.confirmar_sobrestock) {
      const [prod] = await conexion.execute<RowDataPacket[]>(
        "SELECT stock_maximo FROM productos WHERE id = ?",
        [datos.producto_id],
      );
      const stockMaximo = prod[0]?.stock_maximo == null ? null : Number(prod[0].stock_maximo);
      if (stockMaximo !== null && nuevoStock > stockMaximo) {
        throw new AppError(
          409,
          `Con este movimiento la existencia quedaría en ${nuevoStock} y el stock máximo es ${stockMaximo} (${nuevoStock - stockMaximo} de más).`,
          {
            codigo: "SOBRESTOCK",
            stock_actual: stockActual,
            stock_maximo: stockMaximo,
            nuevo_stock: nuevoStock,
            excedente: nuevoStock - stockMaximo,
          },
        );
      }
    }

    const motivo = proveedor
      ? `Proveedor: ${proveedor}${datos.motivo?.trim() ? ` | ${datos.motivo.trim()}` : ""}`
      : datos.motivo ?? null;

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
        motivo,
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
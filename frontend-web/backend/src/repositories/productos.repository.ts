import { randomUUID } from "node:crypto";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { pool } from "../config/database.ts";
import type {
  ActualizarProducto,
  EstadoProducto,
  NuevoProducto,
  Producto,
} from "../types/catalogo.ts";

type ProductoRow = Producto & RowDataPacket;

export async function listarProductos(filtros?: {
  categoria_id?: string;
  estado?: EstadoProducto;
  busqueda?: string;
}): Promise<Producto[]> {
  let sql = `
    SELECT p.*, c.nombre AS categoria_nombre
    FROM productos p
    INNER JOIN categorias c ON c.id = p.categoria_id
    WHERE 1 = 1
  `;
  const valores: Array<string> = [];

  if (filtros?.categoria_id) {
    sql += " AND p.categoria_id = ?";
    valores.push(filtros.categoria_id);
  }
  if (filtros?.estado) {
    sql += " AND p.estado = ?";
    valores.push(filtros.estado);
  }
  if (filtros?.busqueda) {
    sql += " AND (p.nombre LIKE ? OR p.sku LIKE ? OR p.codigo_barras = ?)";
    const patron = `%${filtros.busqueda}%`;
    valores.push(patron, patron, filtros.busqueda);
  }

  sql += " ORDER BY p.creado_en DESC";

  const [rows] = await pool.execute<ProductoRow[]>(sql, valores);
  return rows;
}

export async function buscarProductoPorId(id: string): Promise<Producto | null> {
  const [rows] = await pool.execute<ProductoRow[]>(
    `SELECT p.*, c.nombre AS categoria_nombre
     FROM productos p
     INNER JOIN categorias c ON c.id = p.categoria_id
     WHERE p.id = ?`,
    [id],
  );
  return rows[0] ?? null;
}

export async function crearProducto(datos: NuevoProducto): Promise<Producto> {
  const id = randomUUID();
  const estado = datos.estado ?? "por_exhibir";
  const descontinuadoEn = estado === "descontinuado" ? new Date() : null;

  await pool.execute<ResultSetHeader>(
    `INSERT INTO productos (
      id, categoria_id, sku, codigo_barras, nombre, tono, presentacion,
      precio_costo, precio_normal, precio_promocional, stock_minimo, stock_maximo, foto_url, estado, descontinuado_en
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      datos.categoria_id,
      datos.sku,
      datos.codigo_barras ?? null,
      datos.nombre,
      datos.tono ?? null,
      datos.presentacion ?? null,
      datos.precio_costo,
      datos.precio_normal,
      datos.precio_promocional ?? null,
      datos.stock_minimo ?? 0,
      datos.stock_maximo ?? null,
      datos.foto_url ?? null,
      estado,
      descontinuadoEn,
    ],
  );

  const producto = await buscarProductoPorId(id);
  if (!producto) throw new Error("El producto se guardó, pero no pudo recuperarse.");
  return producto;
}

export async function actualizarProducto(
  id: string,
  datos: ActualizarProducto,
): Promise<Producto | null> {
  const estado = datos.estado ?? "por_exhibir";
  const descontinuadoEn = estado === "descontinuado" ? new Date() : null;

  const [resultado] = await pool.execute<ResultSetHeader>(
    `UPDATE productos SET
      categoria_id = ?, sku = ?, codigo_barras = ?, nombre = ?, tono = ?,
      presentacion = ?, precio_costo = ?, precio_normal = ?, precio_promocional = ?,
      stock_minimo = ?, stock_maximo = ?, foto_url = ?, estado = ?, descontinuado_en = ?
     WHERE id = ?`,
    [
      datos.categoria_id,
      datos.sku,
      datos.codigo_barras ?? null,
      datos.nombre,
      datos.tono ?? null,
      datos.presentacion ?? null,
      datos.precio_costo,
      datos.precio_normal,
      datos.precio_promocional ?? null,
      datos.stock_minimo ?? 0,
      datos.stock_maximo ?? null,
      datos.foto_url ?? null,
      estado,
      descontinuadoEn,
      id,
    ],
  );

  return resultado.affectedRows === 0 ? null : buscarProductoPorId(id);
}

export async function eliminarProducto(id: string): Promise<boolean> {
  const [resultado] = await pool.execute<ResultSetHeader>(
    `DELETE FROM productos WHERE id = ?`,
    [id],
  );
  return resultado.affectedRows > 0;
}

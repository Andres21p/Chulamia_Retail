import { randomUUID } from "node:crypto";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { pool } from "../config/database.ts";
import type { Impresora, NuevaImpresora } from "../types/etiquetas.ts";

type ImpresoraRow = Impresora & RowDataPacket;

const SELECT_BASE = `
  SELECT i.id, i.sucursal_id, s.nombre AS sucursal_nombre,
         i.nombre, i.conexion, i.dpi, i.activa
  FROM impresoras i
  INNER JOIN sucursales s ON s.id = i.sucursal_id
`;

function normalizar(row: ImpresoraRow): Impresora {
  return {
    id: row.id,
    sucursal_id: row.sucursal_id,
    sucursal_nombre: row.sucursal_nombre,
    nombre: row.nombre,
    conexion: row.conexion,
    dpi: Number(row.dpi),
    activa: Boolean(row.activa),
  };
}

export async function listarImpresoras(sucursalId?: string): Promise<Impresora[]> {
  let sql = SELECT_BASE;
  const valores: string[] = [];

  if (sucursalId) {
    sql += " WHERE i.sucursal_id = ?";
    valores.push(sucursalId);
  }
  sql += " ORDER BY s.nombre ASC, i.activa DESC, i.nombre ASC";

  const [rows] = await pool.execute<ImpresoraRow[]>(sql, valores);
  return rows.map(normalizar);
}

export async function buscarImpresoraPorId(id: string): Promise<Impresora | null> {
  const [rows] = await pool.execute<ImpresoraRow[]>(`${SELECT_BASE} WHERE i.id = ?`, [id]);
  return rows[0] ? normalizar(rows[0]) : null;
}

export async function crearImpresora(datos: NuevaImpresora): Promise<Impresora> {
  const id = randomUUID();

  await pool.execute<ResultSetHeader>(
    `INSERT INTO impresoras (id, sucursal_id, nombre, conexion, dpi, activa)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [id, datos.sucursal_id, datos.nombre, datos.conexion, datos.dpi, datos.activa],
  );

  const impresora = await buscarImpresoraPorId(id);
  if (!impresora) throw new Error("La impresora se guardó, pero no pudo recuperarse.");
  return impresora;
}

export async function actualizarImpresora(
  id: string,
  datos: NuevaImpresora,
): Promise<Impresora | null> {
  const [resultado] = await pool.execute<ResultSetHeader>(
    `UPDATE impresoras
     SET sucursal_id = ?, nombre = ?, conexion = ?, dpi = ?, activa = ?
     WHERE id = ?`,
    [datos.sucursal_id, datos.nombre, datos.conexion, datos.dpi, datos.activa, id],
  );

  return resultado.affectedRows === 0 ? null : buscarImpresoraPorId(id);
}

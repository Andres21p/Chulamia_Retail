import { randomUUID } from "node:crypto";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { pool } from "../config/database.ts";
import type { Categoria, NuevaCategoria } from "../types/catalogo.ts";

type CategoriaRow = Categoria & RowDataPacket;

function normalizar(row: CategoriaRow): Categoria {
  return {
    id: row.id,
    nombre: row.nombre,
    orden: Number(row.orden),
    activa: Boolean(row.activa),
  };
}

export async function listarCategorias(): Promise<Categoria[]> {
  const [rows] = await pool.execute<CategoriaRow[]>(
    `SELECT id, nombre, orden, activa
     FROM categorias
     ORDER BY orden ASC, nombre ASC`,
  );
  return rows.map(normalizar);
}

export async function buscarCategoriaPorId(id: string): Promise<Categoria | null> {
  const [rows] = await pool.execute<CategoriaRow[]>(
    `SELECT id, nombre, orden, activa FROM categorias WHERE id = ?`,
    [id],
  );
  return rows[0] ? normalizar(rows[0]) : null;
}

export async function crearCategoria(datos: Required<NuevaCategoria>): Promise<Categoria> {
  const id = randomUUID();

  await pool.execute<ResultSetHeader>(
    `INSERT INTO categorias (id, nombre, orden, activa) VALUES (?, ?, ?, ?)`,
    [id, datos.nombre, datos.orden, datos.activa],
  );

  const categoria = await buscarCategoriaPorId(id);
  if (!categoria) throw new Error("La categoría se guardó, pero no pudo recuperarse.");
  return categoria;
}

export async function actualizarCategoria(
  id: string,
  datos: Required<NuevaCategoria>,
): Promise<Categoria | null> {
  const [resultado] = await pool.execute<ResultSetHeader>(
    `UPDATE categorias SET nombre = ?, orden = ?, activa = ? WHERE id = ?`,
    [datos.nombre, datos.orden, datos.activa, id],
  );

  return resultado.affectedRows === 0 ? null : buscarCategoriaPorId(id);
}

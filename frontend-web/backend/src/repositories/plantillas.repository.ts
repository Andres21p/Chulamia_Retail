import { randomUUID } from "node:crypto";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { pool } from "../config/database.ts";
import type { ElementoEtiqueta, NuevaPlantilla, PlantillaEtiqueta } from "../types/etiquetas.ts";

type PlantillaRow = RowDataPacket & Omit<PlantillaEtiqueta, "elementos"> & {
  elementos: unknown;
};

const SELECT_BASE = `
  SELECT p.id, p.nombre, p.tipo_rollo, p.ancho_mm, p.alto_mm, p.margen_mm,
         p.simbologia, p.orientacion, p.perfil_termico, p.elementos,
         p.creada_por, u.nombre AS creada_por_nombre, p.creado_en
  FROM plantillas_etiqueta p
  LEFT JOIN usuarios u ON u.id = p.creada_por
`;

function normalizar(row: PlantillaRow): PlantillaEtiqueta {
  // mysql2 entrega la columna JSON ya parseada; el valor por defecto de la tabla es {}
  let elementos: unknown = row.elementos;
  if (typeof elementos === "string") elementos = JSON.parse(elementos);

  return {
    id: row.id,
    nombre: row.nombre,
    tipo_rollo: row.tipo_rollo,
    ancho_mm: Number(row.ancho_mm),
    alto_mm: Number(row.alto_mm),
    margen_mm: Number(row.margen_mm),
    simbologia: row.simbologia,
    orientacion: row.orientacion,
    perfil_termico: row.perfil_termico,
    elementos: Array.isArray(elementos) ? (elementos as ElementoEtiqueta[]) : [],
    creada_por: row.creada_por,
    creada_por_nombre: row.creada_por_nombre ?? null,
    creado_en: row.creado_en,
  };
}

export async function listarPlantillas(): Promise<PlantillaEtiqueta[]> {
  const [rows] = await pool.execute<PlantillaRow[]>(`${SELECT_BASE} ORDER BY p.creado_en ASC`);
  return rows.map(normalizar);
}

export async function buscarPlantillaPorId(id: string): Promise<PlantillaEtiqueta | null> {
  const [rows] = await pool.execute<PlantillaRow[]>(`${SELECT_BASE} WHERE p.id = ?`, [id]);
  return rows[0] ? normalizar(rows[0]) : null;
}

export async function crearPlantilla(datos: NuevaPlantilla): Promise<PlantillaEtiqueta> {
  const id = randomUUID();

  await pool.execute<ResultSetHeader>(
    `INSERT INTO plantillas_etiqueta (
      id, nombre, tipo_rollo, ancho_mm, alto_mm, margen_mm,
      simbologia, orientacion, perfil_termico, elementos, creada_por
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CAST(? AS JSON), ?)`,
    [
      id,
      datos.nombre,
      datos.tipo_rollo,
      datos.ancho_mm,
      datos.alto_mm,
      datos.margen_mm,
      datos.simbologia,
      datos.orientacion,
      datos.perfil_termico,
      JSON.stringify(datos.elementos),
      datos.creada_por,
    ],
  );

  const plantilla = await buscarPlantillaPorId(id);
  if (!plantilla) throw new Error("La plantilla se guardó, pero no pudo recuperarse.");
  return plantilla;
}

// creada_por no se modifica al editar: conserva quién la creó
export async function actualizarPlantilla(
  id: string,
  datos: NuevaPlantilla,
): Promise<PlantillaEtiqueta | null> {
  const [resultado] = await pool.execute<ResultSetHeader>(
    `UPDATE plantillas_etiqueta SET
      nombre = ?, tipo_rollo = ?, ancho_mm = ?, alto_mm = ?, margen_mm = ?,
      simbologia = ?, orientacion = ?, perfil_termico = ?, elementos = CAST(? AS JSON)
     WHERE id = ?`,
    [
      datos.nombre,
      datos.tipo_rollo,
      datos.ancho_mm,
      datos.alto_mm,
      datos.margen_mm,
      datos.simbologia,
      datos.orientacion,
      datos.perfil_termico,
      JSON.stringify(datos.elementos),
      id,
    ],
  );

  return resultado.affectedRows === 0 ? null : buscarPlantillaPorId(id);
}

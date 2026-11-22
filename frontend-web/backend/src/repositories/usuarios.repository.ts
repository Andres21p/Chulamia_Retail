import type { RowDataPacket } from "mysql2";
import { pool } from "../config/database.ts";
import type { UsuarioSesion } from "../types/auth.ts";

type UsuarioRow = UsuarioSesion & RowDataPacket & { activo: number };
type UsuarioConHashRow = UsuarioRow & { password_hash: string };

const SELECT_PUBLICO = `
  SELECT u.id, u.nombre, u.email, u.rol, u.activo, u.ultimo_acceso,
         u.sucursal_id, s.nombre AS sucursal_nombre
  FROM usuarios u
  LEFT JOIN sucursales s ON s.id = u.sucursal_id
`;

function aSesion(row: UsuarioRow): UsuarioSesion {
  return {
    id: row.id,
    nombre: row.nombre,
    email: row.email,
    rol: row.rol,
    sucursal_id: row.sucursal_id,
    sucursal_nombre: row.sucursal_nombre,
    ultimo_acceso: row.ultimo_acceso,
  };
}

// Solo para el login: es la única consulta que trae el hash de la contraseña
export async function buscarParaLogin(
  email: string,
): Promise<{ usuario: UsuarioSesion; activo: boolean; passwordHash: string } | null> {
  const [rows] = await pool.execute<UsuarioConHashRow[]>(
    `SELECT u.id, u.nombre, u.email, u.rol, u.activo, u.ultimo_acceso, u.password_hash,
            u.sucursal_id, s.nombre AS sucursal_nombre
     FROM usuarios u
     LEFT JOIN sucursales s ON s.id = u.sucursal_id
     WHERE u.email = ?`,
    [email],
  );
  const row = rows[0];
  if (!row) return null;
  return { usuario: aSesion(row), activo: Boolean(row.activo), passwordHash: row.password_hash };
}

// Usuario activo por id (se consulta en cada petición para respetar bajas inmediatas)
export async function buscarUsuarioActivo(id: string): Promise<UsuarioSesion | null> {
  const [rows] = await pool.execute<UsuarioRow[]>(
    `${SELECT_PUBLICO} WHERE u.id = ? AND u.activo = TRUE`,
    [id],
  );
  return rows[0] ? aSesion(rows[0]) : null;
}

export async function registrarAcceso(id: string): Promise<void> {
  await pool.execute(`UPDATE usuarios SET ultimo_acceso = NOW() WHERE id = ?`, [id]);
}

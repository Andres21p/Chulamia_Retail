import type { RolUsuario, UsuarioPublico } from "../types/usuario";
import { API_BASE, apiFetch } from "./http";

const API_URL = `${API_BASE}/auth`;

interface UsuarioApiRow {
  id: string;
  nombre: string;
  email: string;
  rol: RolUsuario;
  sucursal_id: string | null;
  sucursal_nombre: string | null;
  ultimo_acceso: string | null;
}

function mapearUsuario(row: UsuarioApiRow): UsuarioPublico {
  return {
    id: row.id,
    nombre: row.nombre,
    email: row.email,
    rol: row.rol,
    sucursalId: row.sucursal_id,
    sucursalNombre: row.sucursal_nombre,
    ultimoAcceso: row.ultimo_acceso,
  };
}

export async function login(
  email: string,
  password: string
): Promise<{ token: string; usuario: UsuarioPublico }> {
  let respuesta: Response;
  try {
    respuesta = await fetch(`${API_URL}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
  } catch {
    throw new Error("No hay conexión con el servidor. Verifica que el backend esté encendido.");
  }

  const resultado = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) {
    throw new Error(resultado.mensaje || "Correo o contraseña incorrectos.");
  }
  return { token: resultado.token, usuario: mapearUsuario(resultado.usuario) };
}

// Devuelve null si el token ya no es válido
export async function obtenerPerfil(): Promise<UsuarioPublico | null> {
  const respuesta = await apiFetch(`${API_URL}/perfil`);
  if (respuesta.status === 401) return null;
  if (!respuesta.ok) {
    throw new Error("No se pudo verificar la sesión.");
  }
  return mapearUsuario(await respuesta.json());
}

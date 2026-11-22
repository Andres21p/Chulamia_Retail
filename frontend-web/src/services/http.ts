// Cliente HTTP común: agrega el token de sesión a todas las llamadas al API
// y avisa cuando la sesión expiró (respuesta 401).

export const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

const CLAVE_TOKEN = "chulamia_token";

export function leerToken(): string | null {
  return localStorage.getItem(CLAVE_TOKEN);
}

export function guardarToken(token: string | null): void {
  if (token) localStorage.setItem(CLAVE_TOKEN, token);
  else localStorage.removeItem(CLAVE_TOKEN);
}

// La store de sesión se registra aquí para cerrar sesión ante un 401
// (así este archivo no depende de la store y no hay importaciones circulares).
let alExpirar: (() => void) | null = null;
export function registrarAlExpirarSesion(fn: () => void): void {
  alExpirar = fn;
}

export async function apiFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const token = leerToken();
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const respuesta = await fetch(url, { ...init, headers });

  if (respuesta.status === 401 && token) {
    guardarToken(null);
    alExpirar?.();
  }
  return respuesta;
}

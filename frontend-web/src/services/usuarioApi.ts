import type { UsuarioPublico } from "../types/usuario";

const API_URL = "http://localhost:3000/api/auth";

export async function login(
  email: string,
  password: string
): Promise<{ token: string; usuario: UsuarioPublico }> {
  const respuesta = await fetch(`${API_URL}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  const resultado = await respuesta.json();
  if (!respuesta.ok) {
    throw new Error(resultado.mensaje || "Credenciales incorrectas.");
  }

  // Guardar token directamente en el navegador
  localStorage.setItem("chulamia_token", resultado.token);
  return resultado;
}

export async function obtenerPerfil(): Promise<UsuarioPublico> {
  const token = localStorage.getItem("chulamia_token");

  const respuesta = await fetch(`${API_URL}/perfil`, {
    headers: {
      Authorization: `Bearer ${token ?? ""}`,
    },
  });

  if (!respuesta.ok) {
    throw new Error("Sesión no válida o expirada.");
  }
  return respuesta.json();
}
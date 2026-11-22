// Sesión del usuario (login / logout)
import { create } from "zustand";
import type { UsuarioPublico } from "../types/usuario";
import { login, obtenerPerfil } from "../services/usuarioApi";
import { guardarToken, leerToken, registrarAlExpirarSesion } from "../services/http";

type EstadoSesion = "verificando" | "anonimo" | "autenticado";

interface AuthState {
  estado: EstadoSesion;
  usuario: UsuarioPublico | null;
  aviso: string; // mensaje para la pantalla de login (ej. sesión expirada)
  iniciarSesion: (email: string, password: string) => Promise<void>;
  cerrarSesion: (aviso?: string) => void;
  verificarSesion: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  estado: leerToken() ? "verificando" : "anonimo",
  usuario: null,
  aviso: "",

  iniciarSesion: async (email, password) => {
    const { token, usuario } = await login(email, password);
    guardarToken(token);
    set({ estado: "autenticado", usuario, aviso: "" });
  },

  cerrarSesion: (aviso = "") => {
    guardarToken(null);
    set({ estado: "anonimo", usuario: null, aviso });
  },

  // Al abrir la app: si hay token guardado, confirma que siga siendo válido
  verificarSesion: async () => {
    if (!leerToken()) {
      set({ estado: "anonimo", usuario: null });
      return;
    }
    try {
      const usuario = await obtenerPerfil();
      if (usuario) set({ estado: "autenticado", usuario });
      else set({ estado: "anonimo", usuario: null, aviso: "Tu sesión expiró. Inicia sesión de nuevo." });
    } catch {
      set({ estado: "anonimo", usuario: null, aviso: "No hay conexión con el servidor." });
    }
  },
}));

// Si cualquier llamada al API responde 401, se regresa al login
registrarAlExpirarSesion(() =>
  useAuthStore.getState().cerrarSesion("Tu sesión expiró. Inicia sesión de nuevo.")
);

// Atajos para las páginas
export function useUsuario(): UsuarioPublico | null {
  return useAuthStore((s) => s.usuario);
}

export function usePuedeEditarCatalogo(): boolean {
  return useAuthStore((s) => s.usuario?.rol === "admin" || s.usuario?.rol === "gerente");
}

// Admin y gerente pueden consultar y mover inventario de cualquier sucursal
export function usePuedeCambiarSucursal(): boolean {
  return useAuthStore((s) => s.usuario?.rol === "admin" || s.usuario?.rol === "gerente");
}

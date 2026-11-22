export const rolesPermitidos = ["admin", "gerente", "cajero"] as const;
export type Rol = (typeof rolesPermitidos)[number];

// Datos del usuario con sesión iniciada (nunca incluye password_hash)
export interface UsuarioSesion {
  id: string;
  nombre: string;
  email: string;
  rol: Rol;
  sucursal_id: string | null;
  sucursal_nombre: string | null;
  ultimo_acceso: string | null;
}

// Disponible en req.usuario después de pasar por requiereSesion
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      usuario?: UsuarioSesion;
    }
  }
}

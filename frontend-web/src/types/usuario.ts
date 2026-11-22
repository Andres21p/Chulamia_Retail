//src/types/usuario.ts
//usuarios, sucursales

export type RolUsuario = 'admin' | 'gerente' | 'cajero';

export type Sucursal = {
  id: string;
  nombre: string;
};

// Usuario con sesión iniciada (nunca incluye la contraseña)
export type UsuarioPublico = {
  id: string;
  nombre: string;
  email: string;
  rol: RolUsuario;
  sucursalId: string | null;
  sucursalNombre: string | null;
  ultimoAcceso: string | null;
};

export const NOMBRE_ROL: Record<RolUsuario, string> = {
  admin: 'Administrador',
  gerente: 'Gerente',
  cajero: 'Cajero',
};

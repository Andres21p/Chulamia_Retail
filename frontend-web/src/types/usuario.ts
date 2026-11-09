//src/types/usuario.ts
//usuarios, sucursales

export type RolUsuario = 'admin' | 'cliente' | 'cajero';

export type Sucursal = {
  id_sucursal: number;
  nombre: string;
};

export type Usuario = {
  id_usuario: number;
  nombre: string;
  id_sucursal: number | null;
  email: string;
  password?: string; 
  rol: RolUsuario;
  activo: boolean;
  ultimo_login: Date | string | null; 
  creado_en: Date | string;       
};

export type UsuarioPublico = Omit<Usuario, 'password'>;

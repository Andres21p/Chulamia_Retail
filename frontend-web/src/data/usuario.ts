import type { Sucursal, Usuario, UsuarioPublico } from '../types/usuario';

export const sucursalesSimuladas: Sucursal[] = [
  {
    id_sucursal: 1,
    nombre: 'Chula VIP - Sucursal Centro Principal',
  },
  {
    id_sucursal: 2,
    nombre: 'Chula VIP - Plaza Comercial Sur',
  },
  {
    id_sucursal: 3,
    nombre: 'Chula VIP - Boutique Express Norte',
  },
];

export const usuariosSimulados: Usuario[] = [
  {
    id_usuario: 1,
    nombre: 'Valeria Mendoza',
    id_sucursal: null, // Admin global sin sucursal fija
    email: 'admin@chulavip.com',
    password: '$2a$12$eImiTXuWVxfM37uY4JANjOL.88KV7vo59e.6789abcdefgh', // Hash bcrypt simulado
    rol: 'admin',
    activo: true,
    ultimo_login: '2026-03-01T08:15:00.000Z',
    creado_en: '2026-01-01T10:00:00.000Z',
  },
  {
    id_usuario: 2,
    nombre: 'Daniela Castro',
    id_sucursal: 1, // Sucursal Centro
    email: 'daniela.cajera@chulavip.com',
    password: '$2a$12$eImiTXuWVxfM37uY4JANjOL.88KV7vo59e.12345abcdefg',
    rol: 'cajero',
    activo: true,
    ultimo_login: '2026-03-01T07:55:00.000Z',
    creado_en: '2026-01-15T09:30:00.000Z',
  },
  {
    id_usuario: 3,
    nombre: 'Sofía Morales',
    id_sucursal: 2, // Plaza Sur
    email: 'sofia.cajera@chulavip.com',
    password: '$2a$12$eImiTXuWVxfM37uY4JANjOL.88KV7vo59e.98765abcdefg',
    rol: 'cajero',
    activo: true,
    ultimo_login: '2026-02-28T14:10:00.000Z',
    creado_en: '2026-02-01T11:00:00.000Z',
  },
  {
    id_usuario: 4,
    nombre: 'Mariana López',
    id_sucursal: 1,
    email: 'mariana.vip@gmail.com',
    rol: 'cliente',
    activo: true,
    ultimo_login: '2026-03-01T10:15:00.000Z',
    creado_en: '2026-02-10T16:20:00.000Z',
  },
  {
    id_usuario: 5,
    nombre: 'Camila Torres',
    id_sucursal: 2,
    email: 'camila.torres@outlook.com',
    rol: 'cliente',
    activo: true,
    ultimo_login: null, // Usuario registrado que aún no inicia sesión
    creado_en: '2026-02-25T18:45:00.000Z',
  },
];

// Arreglo helper exportado para el frontend excluyendo contraseñas mediante UsuarioPublico
export const usuariosPublicosSimulados: UsuarioPublico[] = usuariosSimulados.map((usuario) => {
  const usuarioSinPassword = { ...usuario };
  delete usuarioSinPassword.password;
  return usuarioSinPassword;
});
import { Link, NavLink } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { NOMBRE_ROL } from '../types/usuario';
import EstadoCaja from './caja/EstadoCaja';

export function Header() {
  const usuario = useAuthStore((s) => s.usuario);
  const cerrarSesion = useAuthStore((s) => s.cerrarSesion);

  const navItems = [
    { name: 'Dashboard', path: '/dashboard' },
    { name: 'Punto de Venta', path: '/' },
    { name: 'Generador de Etiquetas', path: '/etiquetas' },
    { name: 'Inventario', path: '/inventario' },
    { name: 'Historial', path: '/historial' },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-pink-100 bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 sm:px-6">
        {/* Logo */}
        <div className="shrink-0 py-2 lg:py-4">
          <h1 className="font-serif text-2xl font-bold tracking-tight text-pink-700">
            Chulamía
          </h1>
        </div>

        {/* Navegación por pestañas con NavLink */}
        <nav
          className="order-3 -mx-4 flex w-[calc(100%+2rem)] min-w-0 gap-5 overflow-x-auto px-4 sm:-mx-6 sm:w-[calc(100%+3rem)] sm:px-6 md:order-none md:mx-0 md:w-auto md:flex-1 md:justify-center md:gap-4 lg:gap-6"
          aria-label="Tabs"
        >
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `whitespace-nowrap border-b-2 py-4 text-sm transition-colors ${
                  isActive
                    ? 'border-pink-600 font-semibold text-pink-600'
                    : 'border-transparent font-medium text-slate-600 hover:text-slate-900'
                }`
              }
            >
              {item.name}
            </NavLink>
          ))}
        </nav>

        {/* Estado de caja + Botón de cobro */}
        <div className="flex min-w-0 flex-wrap items-center justify-end gap-2 py-2 sm:gap-4 lg:shrink-0 lg:py-3">
          <EstadoCaja />

          <Link
            to="/"
            className="rounded-xl bg-pink-600 px-5 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-pink-700 active:bg-pink-800"
          >
            Cobrar
          </Link>

          {/* Usuario con sesión */}
          {usuario && (
            <div className="flex items-center gap-3 border-l border-pink-100 pl-4">
              <div className="min-w-0 text-right leading-tight">
                <p className="break-words text-sm font-semibold text-slate-800">{usuario.nombre}</p>
                <p className="text-[11px] text-slate-500">
                  {NOMBRE_ROL[usuario.rol]}
                  {usuario.sucursalNombre ? ` · ${usuario.sucursalNombre}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => cerrarSesion()}
                title="Cerrar sesión"
                aria-label="Cerrar sesión"
                className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-pink-50 hover:text-pink-700"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
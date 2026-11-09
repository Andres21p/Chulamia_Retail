import { NavLink } from 'react-router-dom';

export function Header() {
  const navItems = [
    { name: 'Dashboard', path: '/dashboard' },
    { name: 'Punto de Venta', path: '/' },
    { name: 'Generador de Etiquetas', path: '/etiquetas' },
    { name: 'Inventario', path: '/inventario' },
    { name: 'Historial', path: '/historial' },
  ];

  return (
    <header className="border-b border-pink-100 bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6">
        {/* Logo */}
        <div className="py-4">
          <h1 className="font-serif text-2xl font-bold tracking-tight text-pink-700">
            Chulamía
          </h1>
        </div>

        {/* Navegación por pestañas con NavLink */}
        <nav className="flex space-x-8" aria-label="Tabs">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `border-b-2 py-4 text-sm transition-colors ${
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
        <div className="flex items-center gap-4 py-3">
          <div className="flex items-center gap-2 rounded-full border border-pink-200/70 bg-pink-50/40 px-4 py-1.5 text-xs text-slate-600">
            <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
            <span>
              Caja 01: Turno Matutino ·{" "}
              <a href="#" className="font-medium underline hover:text-pink-700">
                Cerrar Caja
              </a>
            </span>
          </div>

          <button className="rounded-xl bg-pink-600 px-5 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-pink-700 active:bg-pink-800">
            Cobrar
          </button>
        </div>
      </div>
    </header>
  );
}
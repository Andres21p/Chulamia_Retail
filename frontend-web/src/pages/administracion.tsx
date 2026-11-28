// Dashboard operativo con datos reales (ventas completadas del día, sin IVA)
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays } from 'lucide-react';
import type { Dashboard } from '../types/venta';
import { obtenerDashboard } from '../services/ventaApi';
import { obtenerSucursales, type SucursalResumen } from '../services/etiquetaApi';
import { usePuedeCambiarSucursal, useUsuario } from '../store/useAuthStore';
import { dinero, hoyLocal } from '../components/caja/formato';

export function DashboardPage() {
  const usuario = useUsuario();
  const puedeCambiarSucursal = usePuedeCambiarSucursal();

  const [fecha, setFecha] = useState(hoyLocal);
  const [sucursales, setSucursales] = useState<SucursalResumen[]>([]);
  const [sucursalElegida, setSucursalElegida] = useState('');
  const [datos, setDatos] = useState<Dashboard | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const sucursalConsulta = sucursalElegida || undefined;
  const esHoy = fecha === hoyLocal();

  useEffect(() => {
    if (!puedeCambiarSucursal) return;
    let vigente = true;
    obtenerSucursales()
      .then((lista) => vigente && setSucursales(lista))
      .catch(() => {});
    return () => {
      vigente = false;
    };
  }, [puedeCambiarSucursal]);

  useEffect(() => {
    let vigente = true;
    obtenerDashboard(fecha, sucursalConsulta)
      .then((d) => {
        if (!vigente) return;
        setDatos(d);
        setError('');
      })
      .catch((err: unknown) => {
        if (vigente) setError(err instanceof Error ? err.message : 'No se pudo cargar el dashboard.');
      })
      .finally(() => {
        if (vigente) setCargando(false);
      });
    return () => {
      vigente = false;
    };
  }, [fecha, sucursalConsulta]);

  const stats = datos?.stats;

  return (
    <div className="min-h-screen bg-[#FFF9F9] font-sans text-slate-800">
      <main className="motion-enter mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="mb-6 flex min-w-0 flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <h1 className="font-serif text-2xl font-bold text-[#2A1E24] sm:text-3xl">Dashboard Operativo</h1>

          <div className="flex min-w-0 flex-wrap items-center gap-2">
            {puedeCambiarSucursal && sucursales.length > 1 && (
              <select
                value={sucursalElegida || usuario?.sucursalId || ''}
                onChange={(e) => {
                  setCargando(true);
                  setSucursalElegida(e.target.value);
                }}
                aria-label="Sucursal"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium focus:border-[#B82B6E] focus:outline-none"
              >
                {sucursales.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nombre}
                  </option>
                ))}
              </select>
            )}
            <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm">
              <CalendarDays className="h-4 w-4 text-slate-400" />
              <input
                type="date"
                value={fecha}
                max={hoyLocal()}
                onChange={(e) => {
                  if (!e.target.value) return;
                  setCargando(true);
                  setFecha(e.target.value);
                }}
                aria-label="Fecha"
                className="bg-transparent focus:outline-none"
              />
            </label>
          </div>
        </div>

        {error && (
          <div role="alert" className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
            {error}
          </div>
        )}

        {cargando && !datos ? (
          <div className="space-y-6" role="status" aria-label="Cargando dashboard">
            <section className="motion-enter motion-delay-1 grid grid-cols-1 gap-6 md:grid-cols-3">
              {Array.from({ length: 3 }, (_, i) => (
                <div
                  key={i}
                  className={`motion-enter rounded-2xl border border-pink-100/70 bg-white p-6 shadow-2xs ${i === 1 ? "motion-delay-1" : i === 2 ? "motion-delay-2" : ""}`}
                >
                  <div className="skeleton h-4 w-28 rounded" />
                  <div className="skeleton mt-2 h-10 w-40 rounded" />
                  <div className="skeleton mt-1 h-4 w-32 rounded" />
                </div>
              ))}
            </section>
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="min-h-[280px] rounded-2xl border border-pink-100/70 bg-white p-6 shadow-2xs lg:col-span-4">
                <div className="skeleton h-6 w-48 rounded" />
                <div className="mt-8 space-y-6">
                  {Array.from({ length: 4 }, (_, i) => (
                    <div key={i}>
                      <div className="skeleton h-3 w-full rounded" />
                      <div className="skeleton mt-2 h-2 w-3/4 rounded-full" />
                    </div>
                  ))}
                </div>
              </div>
              <div className="min-h-[280px] rounded-2xl border border-pink-100/70 bg-white p-6 shadow-2xs lg:col-span-8">
                <div className="skeleton mb-6 h-7 w-56 rounded" />
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[500px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-pink-100/80 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        <th className="pb-3.5 pl-2">PRODUCTO</th>
                        <th className="pb-3.5">SKU</th>
                        <th className="pb-3.5 text-center">UDS</th>
                        <th className="pb-3.5 pr-2 text-right">TOTAL</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-pink-50/70">
                      {Array.from({ length: 3 }, (_, i) => (
                        <tr key={i}>
                          <td className="py-3.5 pl-2">
                            <div className="flex items-center gap-3">
                              <div className="skeleton h-10 w-10 shrink-0 rounded-xl" />
                              <div className="skeleton h-4 w-2/3 rounded" />
                            </div>
                          </td>
                          <td className="py-3.5"><div className="skeleton h-3 w-16 rounded" /></td>
                          <td className="py-3.5"><div className="skeleton mx-auto h-4 w-8 rounded" /></td>
                          <td className="py-3.5 pr-2"><div className="skeleton ml-auto h-4 w-16 rounded" /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          </div>
        ) : stats ? (
          <div className={cargando ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
            {/* Tarjetas KPI */}
            <section className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <div className="rounded-2xl border border-pink-100/70 bg-white p-6 shadow-2xs">
                <p className="text-xs font-medium text-slate-400">{esHoy ? 'Ventas del día' : 'Ventas'}</p>
                <h2 className="mt-2 font-serif text-3xl font-extrabold text-[#962A4E] sm:text-4xl">
                  {dinero(stats.ventasDelDia)}
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  {stats.piezas} {stats.piezas === 1 ? 'pieza vendida' : 'piezas vendidas'}
                </p>
              </div>

              <div className="rounded-2xl border border-pink-100/70 bg-white p-6 shadow-2xs">
                <p className="text-xs font-medium text-slate-400">Tickets</p>
                <h2 className="mt-2 font-serif text-3xl font-extrabold text-[#962A4E] sm:text-4xl">
                  {stats.ticketsCount}
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Ticket promedio {dinero(stats.ticketPromedio)}
                </p>
              </div>

              <div className="rounded-2xl border border-pink-100/70 bg-white p-6 shadow-2xs">
                <p className="text-xs font-medium text-slate-400">Stock crítico actual</p>
                <h2 className="mt-2 font-serif text-3xl font-extrabold text-[#962A4E] sm:text-4xl">
                  {stats.stockCriticoCount}{' '}
                  <span className="font-serif text-2xl font-bold">
                    {stats.stockCriticoCount === 1 ? 'producto' : 'productos'}
                  </span>
                </h2>
                <Link to="/inventario" className="mt-1 inline-block text-xs font-semibold text-pink-700 underline">
                  Ver en Inventario
                </Link>
              </div>
            </section>

            {/* Categorías + productos más vendidos */}
            <section className="motion-enter motion-delay-2 mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="min-h-[280px] rounded-2xl border border-pink-100/70 bg-white p-6 shadow-2xs lg:col-span-4">
                <h3 className="font-serif text-xl font-bold text-[#2A1E24]">Ventas por categoría</h3>

                {datos.categorias.length === 0 ? (
                  <p className="mt-6 text-sm text-slate-400">Sin ventas registradas.</p>
                ) : (
                  <div className="mt-6 space-y-5">
                    {datos.categorias.map((cat) => (
                      <div key={cat.id} className="space-y-2">
                        <div className="flex justify-between gap-2 text-xs font-semibold text-slate-700">
                          <span>{cat.nombre}</span>
                          <span className="shrink-0 text-slate-400">
                            {dinero(cat.total)} · {cat.porcentaje}%
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-pink-100/60">
                          <div
                            className="h-full rounded-full bg-[#D62866] transition-all duration-500"
                            style={{ width: `${cat.porcentaje}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="min-h-[280px] rounded-2xl border border-pink-100/70 bg-white p-6 shadow-2xs lg:col-span-8">
                <h3 className="mb-6 font-serif text-xl font-bold text-[#2A1E24]">Productos más vendidos</h3>

                {datos.productosTop.length === 0 ? (
                  <p className="text-sm text-slate-400">Sin ventas registradas.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[500px] text-left text-sm">
                      <thead>
                        <tr className="border-b border-pink-100/80 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          <th className="pb-3.5 pl-2">PRODUCTO</th>
                          <th className="pb-3.5">SKU</th>
                          <th className="pb-3.5 text-center">UDS</th>
                          <th className="pb-3.5 pr-2 text-right">TOTAL</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-pink-50/70">
                        {datos.productosTop.map((prod) => (
                          <tr key={prod.id} className="group transition-colors hover:bg-pink-50/20">
                            <td className="py-3.5 pl-2">
                              <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F6DDD6] font-serif text-xs font-bold text-[#83382B]">
                                  {prod.iniciales}
                                </div>
                                <span className="font-bold text-slate-900">{prod.nombre}</span>
                              </div>
                            </td>
                            <td className="py-3.5 font-mono text-xs text-slate-400">{prod.sku}</td>
                            <td className="py-3.5 text-center font-medium text-slate-600">{prod.unidadesVendidas}</td>
                            <td className="py-3.5 pr-2 text-right font-bold text-slate-900">{dinero(prod.totalMonto)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          </div>
        ) : null}
      </main>
    </div>
  );
}

export default DashboardPage;

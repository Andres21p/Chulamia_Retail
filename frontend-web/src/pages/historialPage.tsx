// Historial de ventas y cierres de caja (datos reales). Sin IVA.
import { useEffect, useState } from 'react';
import { CalendarDays, Lock, Loader2, Printer, Receipt, Unlock, X } from 'lucide-react';
import type { CierreConTurno, TicketVenta, VentaResumen } from '../types/venta';
import { NOMBRE_METODO_PAGO } from '../types/venta';
import { obtenerTicket, obtenerVentas } from '../services/ventaApi';
import { obtenerCierres } from '../services/turnoApi';
import { obtenerSucursales, type SucursalResumen } from '../services/etiquetaApi';
import { usePuedeCambiarSucursal, useUsuario } from '../store/useAuthStore';
import { useShiftStore } from '../store/useShiftStore';
import { dinero, hora, hoyLocal } from '../components/caja/formato';
import CerrarCajaModal from '../components/caja/CerrarCajaModal';
import AbrirCajaModal from '../components/caja/AbrirCajaModal';
import { imprimirTicket } from '../components/pos/imprimirTicket';

function pedirDatos(fecha: string, sucursalId?: string) {
  return Promise.all([obtenerVentas(fecha, sucursalId), obtenerCierres(fecha, sucursalId)]);
}

function Diferencia({ valor }: { valor: number }) {
  const c = Math.round(valor * 100);
  if (c === 0) return <span className="text-emerald-700">Cuadró</span>;
  return c > 0 ? (
    <span className="text-amber-700">Sobraron {dinero(valor)}</span>
  ) : (
    <span className="text-rose-700">Faltaron {dinero(-valor)}</span>
  );
}

export function HistorialPage() {
  const usuario = useUsuario();
  const puedeCambiarSucursal = usePuedeCambiarSucursal();
  const estadoCaja = useShiftStore((s) => s.estado);
  const resumenCaja = useShiftStore((s) => s.resumen);
  const recargarCaja = useShiftStore((s) => s.cargar);

  const [fecha, setFecha] = useState(hoyLocal);
  const [sucursales, setSucursales] = useState<SucursalResumen[]>([]);
  const [sucursalElegida, setSucursalElegida] = useState<string>('');
  const [ventas, setVentas] = useState<VentaResumen[]>([]);
  const [cierres, setCierres] = useState<CierreConTurno[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [ticket, setTicket] = useState<TicketVenta | null>(null);
  const [abriendoTicket, setAbriendoTicket] = useState<string | null>(null);
  const [modalCaja, setModalCaja] = useState<'cerrar' | 'abrir' | null>(null);
  const [version, setVersion] = useState(0); // para volver a consultar

  const sucursalConsulta = sucursalElegida || undefined;
  const esMiSucursalHoy =
    (!sucursalElegida || sucursalElegida === usuario?.sucursalId) && fecha === hoyLocal();

  // Lista de sucursales (solo admin y gerente)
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

  // Ventas y cierres del día elegido
  useEffect(() => {
    let vigente = true;
    pedirDatos(fecha, sucursalConsulta)
      .then(([listaVentas, listaCierres]) => {
        if (!vigente) return;
        setVentas(listaVentas);
        setCierres(listaCierres);
        setError('');
      })
      .catch((err: unknown) => {
        if (vigente) setError(err instanceof Error ? err.message : 'No se pudo cargar el historial.');
      })
      .finally(() => {
        if (vigente) setCargando(false);
      });
    return () => {
      vigente = false;
    };
  }, [fecha, sucursalConsulta, version]);

  // Totales de la caja al día al entrar a la página
  useEffect(() => {
    void recargarCaja();
  }, [recargarCaja]);

  // Si la caja se abre o se cierra (desde aquí o desde el encabezado),
  // se vuelven a consultar ventas y cierres
  useEffect(
    () =>
      useShiftStore.subscribe((actual, anterior) => {
        if (actual.resumen?.turno.id !== anterior.resumen?.turno.id) {
          setVersion((v) => v + 1);
        }
      }),
    []
  );

  const abrirTicket = async (ventaId: string) => {
    setAbriendoTicket(ventaId);
    try {
      setTicket(await obtenerTicket(ventaId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo abrir el ticket.');
    } finally {
      setAbriendoTicket(null);
    }
  };

  const completadas = ventas.filter((v) => v.estado === 'completada');
  const totalDia = completadas.reduce((s, v) => s + Math.round(v.total * 100), 0) / 100;

  return (
    <div className="min-h-screen bg-pink-50/30 font-sans text-slate-800">
      <main className="motion-enter mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {/* Título y filtros */}
        <div className="mb-8 flex min-w-0 flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-serif text-3xl font-bold text-slate-900">Historial de Ventas y Cierre de Caja</h1>
            <p className="mt-1 text-sm text-slate-500">
              {cargando ? (
                <span className="skeleton inline-block h-4 w-56 max-w-full rounded align-middle" role="status" aria-label="Cargando resumen del historial" />
              ) : (
                <>
                  {completadas.length} {completadas.length === 1 ? 'ticket' : 'tickets'} · {dinero(totalDia)} vendidos
                </>
              )}
            </p>
          </div>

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

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Transacciones */}
          <div className="rounded-2xl border border-pink-100 bg-white/80 p-6 shadow-sm backdrop-blur-xs lg:col-span-8">
            <h2 className="mb-6 flex items-center gap-2 font-serif text-xl font-bold text-slate-800">
              <Receipt className="h-5 w-5 text-pink-700" />
              Transacciones Registradas
            </h2>

            {cargando ? (
              <div className="overflow-x-auto" role="status" aria-label="Cargando ventas">
                <table className="w-full min-w-[680px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-pink-100/60 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      <th className="pb-3">Ticket</th>
                      <th className="pb-3">Hora</th>
                      <th className="pb-3">Atendió</th>
                      <th className="pb-3">Pago</th>
                      <th className="pb-3 text-right">Total</th>
                      <th className="pb-3 text-right">Revisión</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-pink-50">
                    {Array.from({ length: 6 }, (_, i) => (
                      <tr key={i} className="motion-enter" style={{ animationDelay: `${i * 45}ms` }}>
                        <td className="py-4"><div className="skeleton h-4 w-14 rounded" /></td>
                        <td className="py-4"><div className="skeleton h-4 w-12 rounded" /></td>
                        <td className="py-4">
                          <div className="skeleton h-4 w-24 rounded" />
                          <div className="skeleton mt-1 h-3 w-20 rounded" />
                        </td>
                        <td className="py-4"><div className="skeleton h-3 w-20 rounded" /></td>
                        <td className="py-4">
                          <div className="skeleton ml-auto h-4 w-16 rounded" />
                          <div className="skeleton mt-1 ml-auto h-3 w-12 rounded" />
                        </td>
                        <td className="py-4"><div className="skeleton ml-auto h-4 w-20 rounded" /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : ventas.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500">No hay ventas registradas este día.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-pink-100/60 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      <th className="pb-3">Ticket</th>
                      <th className="pb-3">Hora</th>
                      <th className="pb-3">Atendió</th>
                      <th className="pb-3">Pago</th>
                      <th className="pb-3 text-right">Total</th>
                      <th className="pb-3 text-right">Revisión</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-pink-50">
                    {ventas.map((venta) => (
                      <tr key={venta.id} className="group transition-colors hover:bg-pink-50/40">
                        <td className="py-4">
                          <div className="font-bold text-slate-800">{venta.folio}</div>
                          {venta.estado !== 'completada' && (
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                              {venta.estado}
                            </span>
                          )}
                        </td>
                        <td className="py-4 text-slate-600">{hora(venta.creadaEn)}</td>
                        <td className="py-4 text-slate-600">
                          <div>{venta.cajeroNombre}</div>
                          <div className="text-[11px] text-slate-400">Turno {venta.turnoNombre}</div>
                        </td>
                        <td className="py-4 text-xs text-slate-600">
                          {venta.metodos.map((m) => NOMBRE_METODO_PAGO[m]).join(' + ')}
                        </td>
                        <td className="py-4 text-right">
                          <div className="font-bold text-slate-900">{dinero(venta.total)}</div>
                          <div className="text-[11px] text-slate-400">
                            {venta.articulos} {venta.articulos === 1 ? 'pieza' : 'piezas'}
                          </div>
                        </td>
                        <td className="py-4 text-right">
                          <button
                            onClick={() => void abrirTicket(venta.id)}
                            disabled={abriendoTicket !== null}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-pink-700 underline underline-offset-2 transition-colors hover:text-pink-900 disabled:opacity-50"
                          >
                            {abriendoTicket === venta.id && <Loader2 className="h-3 w-3 animate-spin" />}
                            Revisar ticket
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Caja */}
          <div className="space-y-6 lg:col-span-4">
            {esMiSucursalHoy && estadoCaja !== 'sin_sucursal' && (
              <div className="flex flex-col rounded-2xl border border-pink-100 bg-white/80 p-6 shadow-sm backdrop-blur-xs">
                <h2 className="font-serif text-xl font-bold text-slate-900">Cierre de caja</h2>

                {estadoCaja === 'abierta' && resumenCaja ? (
                  <>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Turno {resumenCaja.turno.nombre} · desde {hora(resumenCaja.turno.abiertoEn)} ·{' '}
                      {resumenCaja.turno.usuarioNombre}
                    </p>
                    <div className="mt-6 space-y-3 text-sm">
                      <div className="flex justify-between text-slate-600">
                        <span>Fondo inicial</span>
                        <span className="font-semibold text-slate-800">{dinero(resumenCaja.turno.fondoInicial)}</span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>Efectivo</span>
                        <span className="font-semibold text-slate-800">{dinero(resumenCaja.totalEfectivo)}</span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>Tarjeta</span>
                        <span className="font-semibold text-slate-800">{dinero(resumenCaja.totalTarjeta)}</span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>Transf. / QR</span>
                        <span className="font-semibold text-slate-800">{dinero(resumenCaja.totalTransferencia)}</span>
                      </div>
                    </div>
                    <div className="mt-6 border-t border-pink-100 pt-4">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        Total ingresos del turno
                      </span>
                      <div className="mt-1 font-serif text-4xl font-extrabold text-pink-700">
                        {dinero(resumenCaja.totalVentas)}
                      </div>
                    </div>
                    <button
                      onClick={() => setModalCaja('cerrar')}
                      className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-pink-900/80 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-pink-900"
                    >
                      <Lock className="h-4 w-4" />
                      Cerrar caja
                    </button>
                  </>
                ) : estadoCaja === 'cerrada' ? (
                  <>
                    <p className="mt-2 text-sm text-slate-500">La caja está cerrada.</p>
                    <button
                      onClick={() => setModalCaja('abrir')}
                      className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Unlock className="h-4 w-4" />
                      Abrir caja
                    </button>
                  </>
                ) : (
                  <p className="mt-2 text-sm text-slate-500 animate-pulse">Consultando caja...</p>
                )}
              </div>
            )}

            {/* Cierres del día */}
            <div className="rounded-2xl border border-pink-100 bg-white/80 p-6 shadow-sm backdrop-blur-xs">
              <h2 className="font-serif text-lg font-bold text-slate-900">Cierres del día</h2>
              {cargando ? (
                <div className="mt-4 space-y-4" role="status" aria-label="Cargando cierres">
                  <div className="rounded-xl border border-slate-100 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="skeleton h-4 w-2/3 rounded" />
                      <div className="skeleton h-4 w-16 rounded" />
                    </div>
                    <div className="skeleton mt-1 h-3 w-full rounded" />
                    <div className="mt-2 grid grid-cols-3 gap-1">
                      <div className="skeleton h-3 rounded" />
                      <div className="skeleton h-3 rounded" />
                      <div className="skeleton h-3 rounded" />
                    </div>
                    <div className="mt-2 flex justify-between gap-2">
                      <div className="skeleton h-3 w-2/3 rounded" />
                      <div className="skeleton h-3 w-16 rounded" />
                    </div>
                  </div>
                </div>
              ) : cierres.length === 0 ? (
                <p className="mt-2 text-sm text-slate-500">Sin cierres de caja este día.</p>
              ) : (
                <ul className="mt-4 space-y-4">
                  {cierres.map((c) => (
                    <li key={c.id} className="rounded-xl border border-slate-100 p-3 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-800">Turno {c.turnoNombre}</span>
                        <span className="font-bold text-slate-900">{dinero(c.totalTurno)}</span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {hora(c.abiertoEn)} – {hora(c.cerradoEn)} · abrió {c.abiertoPor} · cerró {c.usuarioNombre}
                      </p>
                      <div className="mt-2 grid grid-cols-3 gap-1 text-[11px] text-slate-500">
                        <span>Efe. {dinero(c.totalEfectivo)}</span>
                        <span>Tar. {dinero(c.totalTarjeta)}</span>
                        <span>Tra. {dinero(c.totalTransferencia)}</span>
                      </div>
                      <div className="mt-2 flex items-center justify-between text-xs">
                        <span className="text-slate-500">
                          Contado {dinero(c.efectivoContado)} de {dinero(c.efectivoEsperado)}
                        </span>
                        <span className="font-semibold">
                          <Diferencia valor={c.diferencia} />
                        </span>
                      </div>
                      {c.notas && <p className="mt-1 text-[11px] italic text-slate-500">“{c.notas}”</p>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Detalle del ticket */}
      {ticket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="flex max-h-[90vh] w-full max-w-md flex-col rounded-3xl bg-white p-4 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-serif text-2xl font-bold text-slate-900">
                  Ticket <span className="font-sans text-xl text-slate-500">{ticket.folio}</span>
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {ticket.completadaEn} · {ticket.cajeroNombre} · Turno {ticket.turnoNombre}
                </p>
              </div>
              <button
                onClick={() => setTicket(null)}
                aria-label="Cerrar"
                className="rounded-full p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="-mx-1 my-6 flex-1 space-y-3 overflow-y-auto px-1">
              {ticket.items.map((item) => (
                <div key={item.productoId} className="flex justify-between gap-2 text-sm">
                  <span className="text-slate-700">
                    {item.nombre}
                    {item.tono && <span className="text-slate-400"> · {item.tono}</span>}{' '}
                    <span className="text-slate-400">
                      × {item.cantidad} ({dinero(item.precioUnitario)} c/u)
                    </span>
                  </span>
                  <span className="shrink-0 font-bold text-slate-900">{dinero(item.totalLinea)}</span>
                </div>
              ))}
            </div>

            <div className="space-y-1 border-t border-slate-100 pt-4 text-xs text-slate-500">
              {ticket.pagos.map((p, i) => (
                <div key={i} className="flex justify-between">
                  <span>
                    {NOMBRE_METODO_PAGO[p.metodo]}
                    {p.recibido != null && ` · recibido ${dinero(p.recibido)}`}
                    {p.cambio != null && p.cambio > 0 && ` · cambio ${dinero(p.cambio)}`}
                    {p.referencia && ` · ref. ${p.referencia}`}
                  </span>
                  <span>{dinero(p.monto)}</span>
                </div>
              ))}
            </div>

            <div className="my-6 flex items-baseline justify-between border-t border-slate-100 pt-4">
              <span className="font-serif text-2xl font-bold text-slate-900">
                Total <span className="font-sans text-sm font-normal text-slate-400">({ticket.articulos} pzs)</span>
              </span>
              <span className="font-serif text-3xl font-extrabold text-pink-700">{dinero(ticket.total)}</span>
            </div>

            <button
              onClick={() => imprimirTicket(ticket)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-pink-700 py-3.5 text-sm font-semibold text-white shadow-md transition-colors hover:bg-pink-800 active:bg-pink-900"
            >
              <Printer className="h-4 w-4" />
              Reimprimir
            </button>
          </div>
        </div>
      )}

      {modalCaja === 'cerrar' && <CerrarCajaModal onCerrar={() => setModalCaja(null)} />}
      {modalCaja === 'abrir' && <AbrirCajaModal onCerrar={() => setModalCaja(null)} />}
    </div>
  );
}

export default HistorialPage;

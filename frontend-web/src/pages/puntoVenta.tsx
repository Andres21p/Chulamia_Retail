// Punto de venta: buscar/escanear productos, armar el ticket y cobrar.
// Sin IVA: el total es la suma de los precios de venta.
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { PackageX, ScanBarcode } from "lucide-react";
import type { Producto } from "../types/inventario";
import type { TicketVenta } from "../types/venta";
import { obtenerInventarioConExistencias } from "../services/inventarioApi";
import { useUsuario } from "../store/useAuthStore";
import { useShiftStore } from "../store/useShiftStore";
import { useCartStore } from "../store/useCartStore";
import Carrito from "../components/pos/Carrito";
import CobroModal from "../components/pos/CobroModal";
import TicketModal from "../components/pos/TicketModal";
import AbrirCajaModal from "../components/caja/AbrirCajaModal";
import { dinero } from "../components/caja/formato";

const MAX_RESULTADOS = 60;

function pedirProductos(sucursalId: string): Promise<Producto[]> {
  return obtenerInventarioConExistencias(sucursalId).then((lista) =>
    lista.filter((p) => p.estado !== "descontinuado")
  );
}

export function PuntoVentaPage() {
  const usuario = useUsuario();
  const sucursalId = usuario?.sucursalId ?? null;
  const cajaAbierta = useShiftStore((s) => s.estado === "abierta");
  const recargarCaja = useShiftStore((s) => s.cargar);
  const renglones = useCartStore((s) => s.renglones);
  const agregar = useCartStore((s) => s.agregar);
  const vaciar = useCartStore((s) => s.vaciar);
  const actualizarProductos = useCartStore((s) => s.actualizarProductos);

  const [productos, setProductos] = useState<Producto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [aviso, setAviso] = useState("");
  const [modal, setModal] = useState<"cobro" | "abrir" | null>(null);
  const [ticket, setTicket] = useState<TicketVenta | null>(null);
  const buscadorRef = useRef<HTMLInputElement>(null);

  const aplicarProductos = useCallback(
    (lista: Producto[]) => {
      setProductos(lista);
      actualizarProductos(lista); // el carrito toma el stock actualizado
      setError("");
      setCargando(false);
    },
    [actualizarProductos]
  );

  // Carga inicial (el estado se actualiza cuando llega la respuesta)
  useEffect(() => {
    if (!sucursalId) return;
    let vigente = true;
    pedirProductos(sucursalId)
      .then((lista) => vigente && aplicarProductos(lista))
      .catch((err: unknown) => {
        if (!vigente) return;
        setError(err instanceof Error ? err.message : "No se pudieron cargar los productos.");
        setCargando(false);
      });
    return () => {
      vigente = false;
    };
  }, [sucursalId, aplicarProductos]);

  // F12 abre el cobro
  const puedeCobrar = cajaAbierta && renglones.length > 0;
  useEffect(() => {
    const alPresionar = (e: globalThis.KeyboardEvent) => {
      if (e.key === "F12" && puedeCobrar && !modal && !ticket) {
        e.preventDefault();
        setModal("cobro");
      }
    };
    window.addEventListener("keydown", alPresionar);
    return () => window.removeEventListener("keydown", alPresionar);
  }, [puedeCobrar, modal, ticket]);

  const filtrados = useMemo(() => {
    const t = busqueda.trim().toLowerCase();
    if (!t) return productos;
    return productos.filter(
      (p) =>
        p.nombre.toLowerCase().includes(t) ||
        p.sku.toLowerCase().includes(t) ||
        (p.codigoBarras?.toLowerCase().includes(t) ?? false) ||
        (p.tono?.toLowerCase().includes(t) ?? false)
    );
  }, [productos, busqueda]);

  const agregarProducto = (producto: Producto) => {
    const problema = agregar(producto);
    setAviso(problema ?? "");
  };

  // Enter en el buscador: un lector de código de barras escribe el código y manda Enter
  const alTeclear = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const t = busqueda.trim().toLowerCase();
    if (!t) return;

    const exacto = productos.find(
      (p) => p.codigoBarras?.toLowerCase() === t || p.sku.toLowerCase() === t
    );
    const elegido = exacto ?? (filtrados.length === 1 ? filtrados[0] : undefined);

    if (elegido) {
      agregarProducto(elegido);
      setBusqueda("");
    } else {
      setAviso(
        filtrados.length === 0
          ? `No se encontró ningún producto con "${busqueda.trim()}".`
          : "Hay varios resultados: toca el producto que quieres agregar."
      );
    }
  };

  const ventaRegistrada = (nuevo: TicketVenta) => {
    setModal(null);
    setTicket(nuevo);
    vaciar();
    void recargarCaja(); // la caja se queda con los totales al día
    if (sucursalId) void pedirProductos(sucursalId).then(aplicarProductos).catch(() => {});
  };

  const nuevaVenta = () => {
    setTicket(null);
    setAviso("");
    setBusqueda("");
    setTimeout(() => buscadorRef.current?.focus(), 0);
  };

  if (!sucursalId) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-12 text-center text-sm text-slate-600">
        Tu usuario no tiene una sucursal asignada, así que no puede vender. Pide a un administrador que te asigne una.
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FDF9FA] font-sans">
      <main className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-4 sm:px-6 sm:py-6 lg:grid-cols-[minmax(0,1fr)_400px]">
        {/* Productos */}
        <section className="motion-enter min-w-0">
          <div className="relative mb-3">
            <ScanBarcode className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
            <input
              ref={buscadorRef}
              autoFocus
              value={busqueda}
              onChange={(e) => {
                setBusqueda(e.target.value);
                setAviso("");
              }}
              onKeyDown={alTeclear}
              placeholder="Escanea el código de barras o busca por nombre, SKU o tono"
              aria-label="Buscar producto"
              className="w-full rounded-2xl border border-slate-200 bg-white py-3.5 pl-12 pr-4 text-sm shadow-xs focus:border-[#B82B6E] focus:outline-none"
            />
          </div>

          {aviso && (
            <div role="status" className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
              {aviso}
            </div>
          )}
          {error && (
            <div role="alert" className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">
              {error}
            </div>
          )}

          {cargando ? (
            <div
              className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4"
              role="status"
              aria-label="Cargando productos"
            >
              {Array.from({ length: 8 }, (_, i) => (
                <div
                  key={i}
                  className="motion-enter min-h-28 rounded-2xl border border-slate-200 bg-white p-3"
                  style={{ animationDelay: `${Math.min(i, 7) * 35}ms` }}
                >
                  <div className="skeleton h-4 w-3/4 rounded" />
                  <div className="skeleton mt-2 h-3 w-1/2 rounded" />
                  <div className="mt-6 flex items-end justify-between">
                    <div className="skeleton h-5 w-16 rounded" />
                    <div className="skeleton h-3 w-12 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : filtrados.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-16 text-center text-slate-400">
              <PackageX className="h-8 w-8" />
              <p className="text-sm">
                {productos.length === 0
                  ? "Aún no hay productos a la venta. Agrégalos en Inventario."
                  : "Ningún producto coincide con la búsqueda."}
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                {filtrados.slice(0, MAX_RESULTADOS).map((p, index) => {
                  const agotado = p.stockActual <= 0;
                  const enCarrito = renglones.find((r) => r.producto.id === p.id)?.cantidad ?? 0;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => agregarProducto(p)}
                      disabled={agotado}
                      className={`motion-enter relative flex min-w-0 flex-col rounded-2xl border bg-white p-3 text-left shadow-2xs transition ${
                        agotado
                          ? "cursor-not-allowed border-slate-100 opacity-50"
                          : "border-slate-200 hover:-translate-y-0.5 hover:border-pink-300 hover:shadow-md"
                      }`}
                      style={{ animationDelay: `${Math.min(index, 12) * 35}ms` }}
                    >
                      {enCarrito > 0 && (
                        <span className="absolute right-2 top-2 rounded-full bg-pink-600 px-2 py-0.5 text-[11px] font-bold text-white">
                          {enCarrito}
                        </span>
                      )}
                      <span className="line-clamp-2 pr-6 text-sm font-semibold text-slate-800">{p.nombre}</span>
                      <span className="mt-0.5 truncate text-[11px] text-slate-400">
                        {[p.tono, p.presentacion].filter(Boolean).join(" · ") || p.sku}
                      </span>
                      <div className="mt-auto flex items-end justify-between pt-3">
                        <span className="text-base font-extrabold text-slate-900">{dinero(p.precioNormal)}</span>
                        <span
                          className={`text-[11px] font-semibold ${
                            agotado ? "text-rose-600" : p.stockActual <= p.stockMinimo ? "text-amber-600" : "text-slate-400"
                          }`}
                        >
                          {agotado ? "Agotado" : `${p.stockActual} disp.`}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
              {filtrados.length > MAX_RESULTADOS && (
                <p className="mt-3 text-center text-xs text-slate-400">
                  Mostrando {MAX_RESULTADOS} de {filtrados.length}. Escribe más para afinar la búsqueda.
                </p>
              )}
            </>
          )}
        </section>

        {/* Ticket */}
        <div className="motion-enter motion-delay-1 min-w-0">
          <Carrito
            sucursalNombre={usuario?.sucursalNombre ?? ""}
            cajaAbierta={cajaAbierta}
            onCobrar={() => setModal("cobro")}
            onAbrirCaja={() => setModal("abrir")}
          />
        </div>
      </main>

      {modal === "cobro" && (
        <CobroModal onCerrar={() => setModal(null)} onVentaRegistrada={ventaRegistrada} />
      )}
      {modal === "abrir" && <AbrirCajaModal onCerrar={() => setModal(null)} />}
      {ticket && <TicketModal ticket={ticket} onNuevaVenta={nuevaVenta} />}
    </div>
  );
}

export default PuntoVentaPage;

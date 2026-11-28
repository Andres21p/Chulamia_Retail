import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { piezasCarrito, totalCarrito, useCartStore } from "../../store/useCartStore";
import { dinero } from "../caja/formato";

type Props = {
  sucursalNombre: string;
  cajaAbierta: boolean;
  onCobrar: () => void;
  onAbrirCaja: () => void;
};

function iniciales(nombre: string): string {
  return nombre
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}

// Ticket en curso (diseño basado en la barra lateral original del proyecto)
export default function Carrito({ sucursalNombre, cajaAbierta, onCobrar, onAbrirCaja }: Props) {
  const renglones = useCartStore((s) => s.renglones);
  const cambiarCantidad = useCartStore((s) => s.cambiarCantidad);
  const quitar = useCartStore((s) => s.quitar);
  const vaciar = useCartStore((s) => s.vaciar);

  const total = totalCarrito(renglones);
  const piezas = piezasCarrito(renglones);
  const puedeCobrar = cajaAbierta && renglones.length > 0;

  return (
    <aside className="flex min-w-0 w-full flex-col rounded-2xl border border-pink-100 bg-white p-4 shadow-sm lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)]">
      {/* Cabecera del ticket */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <span className="rounded-md bg-pink-100 px-2.5 py-1 text-xs font-bold text-pink-700">Ticket nuevo</span>
          <span className="text-xs font-medium text-slate-500">{sucursalNombre}</span>
        </div>
        {renglones.length > 0 && (
          <button
            type="button"
            onClick={vaciar}
            className="text-xs font-medium text-slate-400 hover:text-rose-600"
          >
            Vaciar
          </button>
        )}
      </div>

      {/* Renglones */}
      <div className="-mx-1 my-3 min-h-40 flex-1 space-y-2.5 overflow-y-auto px-1">
        {renglones.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 py-10 text-center text-slate-400">
            <ShoppingBag className="h-8 w-8" />
            <p className="text-xs">Escanea o toca un producto para agregarlo.</p>
          </div>
        ) : (
          renglones.map(({ producto, cantidad }) => (
            <div
              key={producto.id}
              className="flex items-start justify-between gap-2 rounded-xl border border-slate-100 bg-white p-2.5 shadow-2xs"
            >
              <div className="flex min-w-0 gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-pink-100/70 text-xs font-bold text-pink-700">
                  {iniciales(producto.nombre)}
                </div>
                <div className="min-w-0">
                  <h4 className="truncate text-xs font-bold text-slate-800">{producto.nombre}</h4>
                  <p className="truncate text-[11px] text-slate-400">
                    {[producto.tono, producto.sku].filter(Boolean).join(" · ")}
                  </p>
                  <span className="text-xs font-semibold text-slate-600">{dinero(producto.precioNormal)} c/u</span>
                </div>
              </div>

              <div className="flex shrink-0 flex-col items-end gap-1.5">
                <div className="flex items-center gap-2 rounded-lg border border-slate-200 px-1.5 py-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => cambiarCantidad(producto.id, -1)}
                    aria-label={`Quitar una pieza de ${producto.nombre}`}
                    className="text-slate-500 hover:text-slate-800"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="w-5 text-center font-bold text-slate-800">{cantidad}</span>
                  <button
                    type="button"
                    onClick={() => cambiarCantidad(producto.id, 1)}
                    disabled={cantidad >= producto.stockActual}
                    aria-label={`Agregar una pieza de ${producto.nombre}`}
                    title={cantidad >= producto.stockActual ? "No hay más existencias" : undefined}
                    className="text-slate-500 hover:text-slate-800 disabled:opacity-30"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-slate-900">
                    {dinero(producto.precioNormal * cantidad)}
                  </span>
                  <button
                    type="button"
                    onClick={() => quitar(producto.id)}
                    aria-label={`Quitar ${producto.nombre} del ticket`}
                    className="text-slate-300 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Total (sin IVA) */}
      <div className="border-t border-slate-100 pt-3">
        <div className="flex items-baseline justify-between">
          <div>
            <span className="text-xs font-bold text-slate-900">Total a pagar</span>
            <p className="text-[10px] text-slate-400">
              {piezas} {piezas === 1 ? "pieza" : "piezas"} · MXN
            </p>
          </div>
          <span className="font-serif text-2xl font-extrabold text-pink-700">{dinero(total)}</span>
        </div>
      </div>

      {/* Cobro */}
      <div className="mt-4 space-y-2">
        {!cajaAbierta && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            La caja está cerrada.{" "}
            <button type="button" onClick={onAbrirCaja} className="font-semibold underline">
              Abrir caja
            </button>{" "}
            para poder cobrar.
          </div>
        )}
        <button
          type="button"
          onClick={onCobrar}
          disabled={!puedeCobrar}
          className="flex w-full items-center justify-between rounded-xl bg-pink-700 px-5 py-3.5 text-sm font-bold text-white shadow-md transition-colors hover:bg-pink-800 active:bg-pink-900 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
        >
          <span>Cobrar</span>
          <div className="flex items-center gap-2">
            <span>{dinero(total)}</span>
            <span className="rounded bg-black/20 px-1.5 py-0.5 text-[10px] font-semibold">F12</span>
          </div>
        </button>
      </div>
    </aside>
  );
}

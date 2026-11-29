import { Loader2, X } from "lucide-react";
import type { FormEvent } from "react";
import type { Producto, TipoMovimiento } from "../../types/inventario";

type Props = {
  producto: Producto | null;
  tipoMovimiento: TipoMovimiento;
  setTipoMovimiento: (tipo: TipoMovimiento) => void;
  cantidadMovimiento: number;
  setCantidadMovimiento: (cantidad: number) => void;
  motivoMovimiento: string;
  setMotivoMovimiento: (motivo: string) => void;
  proveedor: string;
  setProveedor: (proveedor: string) => void;
  onGuardar: (e: FormEvent<HTMLFormElement>) => void;
  onCerrar: () => void;
  guardando: boolean;
  error: string;
};

export default function MovimientoStockModal({
  producto,
  tipoMovimiento,
  setTipoMovimiento,
  cantidadMovimiento,
  setCantidadMovimiento,
  motivoMovimiento,
  setMotivoMovimiento,
  proveedor,
  setProveedor,
  onGuardar,
  onCerrar,
  guardando,
  error,
}: Props) {
  if (!producto) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-4 shadow-xl sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-serif text-xl font-bold text-[#3B2936]">
              Movimiento de Stock
            </h2>

            <p className="text-xs text-slate-500">
              {producto.nombre} · Actual: {producto.stockActual} uds.
              {producto.stockMaximo !== undefined && ` · Máx: ${producto.stockMaximo}`}
            </p>
          </div>

          <button
            type="button"
            onClick={onCerrar}
            disabled={guardando}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={onGuardar} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Tipo de movimiento
            </label>

            <select
              value={tipoMovimiento}
              onChange={(e) =>
                setTipoMovimiento(e.target.value as TipoMovimiento)
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#B82B6E] focus:outline-none"
            >
              <option value="entrada">
                Entrada de mercancía (+)
              </option>

              <option value="merma">
                Merma / Producto dañado (-)
              </option>

              <option value="ajuste">
                Ajuste de inventario (+/-)
              </option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Cantidad
            </label>

            <input
              type="number"
              required
              min={tipoMovimiento === "ajuste" ? undefined : 1}
              value={cantidadMovimiento}
              onChange={(e) =>
                setCantidadMovimiento(Number(e.target.value))
              }
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#B82B6E] focus:outline-none"
            />
          </div>

          {tipoMovimiento === "entrada" && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Proveedor *
              </label>

              <input
                type="text"
                required
                maxLength={100}
                value={proveedor}
                onChange={(e) => setProveedor(e.target.value)}
                placeholder="Ej. Distribuidora de maquillaje"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#B82B6E] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Motivo (Opcional)
            </label>

            <input
              type="text"
              value={motivoMovimiento}
              onChange={(e) =>
                setMotivoMovimiento(e.target.value)
              }
              placeholder={tipoMovimiento === "entrada" ? "Ej. Pedido semanal" : "Ej. Conteo físico o producto dañado"}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#B82B6E] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onCerrar}
              disabled={guardando}
              className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={guardando}
              className="inline-flex items-center gap-2 rounded-xl bg-[#B82B6E] px-5 py-2 text-sm font-semibold text-white hover:bg-[#9d245d] disabled:opacity-50"
            >
              {guardando && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}

              {guardando
                ? "Registrando..."
                : "Aplicar movimiento"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
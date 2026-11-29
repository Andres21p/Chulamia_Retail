import { Loader2, X } from "lucide-react";
import type { FormEvent } from "react";
import type {
  EstadoProducto,
  Producto,
  ProductoFormInput,
} from "../../types/inventario";

type Props = {
  abierto: boolean;
  productoEditando: Producto | null;
  formProducto: ProductoFormInput;
  setFormProducto: React.Dispatch<
    React.SetStateAction<ProductoFormInput>
  >;
  categoriasDisponibles: {
    id: string;
    nombre: string;
  }[];
  onGuardar: (e: FormEvent<HTMLFormElement>) => void;
  onCerrar: () => void;
  guardando: boolean;
  error: string;
};

// Ganancia por pieza y margen sobre el precio de venta
function ResumenGanancia({ costo, venta }: { costo: number; venta: number }) {
  if (!(venta > 0)) return null;

  const ganancia = venta - costo;
  const margen = (ganancia / venta) * 100;
  const perdida = ganancia < 0;

  return (
    <div
      className={`rounded-xl px-3 py-2 text-xs font-semibold ${
        perdida
          ? "border border-amber-200 bg-amber-50 text-amber-800"
          : "bg-emerald-50 text-emerald-800"
      }`}
    >
      {perdida
        ? `Atención: el precio de venta es menor al costo (pérdida de $${Math.abs(ganancia).toFixed(2)} por pieza).`
        : `Ganancia: $${ganancia.toFixed(2)} por pieza · margen ${margen.toFixed(1)}%`}
    </div>
  );
}

export default function ProductoModal({
  abierto,
  productoEditando,
  formProducto,
  setFormProducto,
  categoriasDisponibles,
  onGuardar,
  onCerrar,
  guardando,
  error,
}: Props) {
  if (!abierto) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-4 shadow-xl sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-serif text-xl font-bold text-[#3B2936]">
            {productoEditando ? "Editar Producto" : "Nuevo Producto"}
          </h2>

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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Nombre *
              </label>

              <input
                type="text"
                required
                value={formProducto.nombre}
                onChange={(e) =>
                  setFormProducto({
                    ...formProducto,
                    nombre: e.target.value,
                  })
                }
                placeholder="Ej. Labial Líquido Matte"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#B82B6E] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Categoría *
              </label>

              <select
                required
                value={formProducto.categoriaId}
                onChange={(e) =>
                  setFormProducto({
                    ...formProducto,
                    categoriaId: e.target.value,
                  })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#B82B6E] focus:outline-none"
              >
                <option value="" disabled>
                  {categoriasDisponibles.length === 0
                    ? "Primero crea una categoría"
                    : "Selecciona una categoría"}
                </option>
                {categoriasDisponibles.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.nombre}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                SKU *
              </label>

              <input
                type="text"
                required
                value={formProducto.sku}
                onChange={(e) =>
                  setFormProducto({
                    ...formProducto,
                    sku: e.target.value,
                  })
                }
                placeholder="CHU-LAB-001"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#B82B6E] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Código de Barras
              </label>

              <input
                type="text"
                value={formProducto.codigoBarras ?? ""}
                onChange={(e) =>
                  setFormProducto({
                    ...formProducto,
                    codigoBarras: e.target.value,
                  })
                }
                placeholder="7501234567890"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#B82B6E] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Tono
              </label>

              <input
                type="text"
                value={formProducto.tono ?? ""}
                onChange={(e) =>
                  setFormProducto({
                    ...formProducto,
                    tono: e.target.value,
                  })
                }
                placeholder="Ej. Rosa Palo"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#B82B6E] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Presentación
              </label>

              <input
                type="text"
                value={formProducto.presentacion ?? ""}
                onChange={(e) =>
                  setFormProducto({
                    ...formProducto,
                    presentacion: e.target.value,
                  })
                }
                placeholder="Ej. 4.5 g"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#B82B6E] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Precio de Costo *
              </label>

              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={formProducto.precioCosto}
                onChange={(e) =>
                  setFormProducto({
                    ...formProducto,
                    precioCosto: Number(e.target.value),
                  })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#B82B6E] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Precio de Venta *
              </label>

              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={formProducto.precioNormal}
                onChange={(e) =>
                  setFormProducto({
                    ...formProducto,
                    precioNormal: Number(e.target.value),
                  })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#B82B6E] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Stock Mínimo *
              </label>

              <input
                type="number"
                min="0"
                required
                value={formProducto.stockMinimo}
                onChange={(e) =>
                  setFormProducto({
                    ...formProducto,
                    stockMinimo: Number(e.target.value),
                  })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#B82B6E] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Stock Máximo
              </label>

              <input
                type="number"
                min={Math.max(1, formProducto.stockMinimo)}
                value={formProducto.stockMaximo ?? ""}
                onChange={(e) =>
                  setFormProducto({
                    ...formProducto,
                    stockMaximo:
                      e.target.value === "" ? undefined : Number(e.target.value),
                  })
                }
                placeholder="Sin límite"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#B82B6E] focus:outline-none"
              />
              <p className="mt-1 text-[11px] text-slate-400">
                Al pasarlo con una entrada se pedirá confirmación.
              </p>
            </div>
          </div>

          <ResumenGanancia
            costo={formProducto.precioCosto}
            venta={formProducto.precioNormal}
          />

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Estado en Tienda
            </label>

            <select
              value={formProducto.estado}
              onChange={(e) =>
                setFormProducto({
                  ...formProducto,
                  estado: e.target.value as EstadoProducto,
                })
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#B82B6E] focus:outline-none"
            >
              <option value="a_la_venta">A la venta</option>
              <option value="por_exhibir">Por exhibir</option>
              <option value="descontinuado">Descontinuado</option>
            </select>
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

              {guardando ? "Guardando..." : "Guardar producto"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
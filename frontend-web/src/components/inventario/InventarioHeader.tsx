import { Printer, Plus, Tags } from "lucide-react";

// Sin la función, el botón no se muestra (ej. cajeros)
type Props = {
  onNuevoProducto?: () => void;
  onCategorias?: () => void;
};

export default function InventarioHeader({
  onNuevoProducto,
  onCategorias,
}: Props) {
  return (
    <div className="mb-6 flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <h1 className="font-serif text-2xl font-bold text-[#3B2936] sm:text-3xl">
        Catálogo e Inventario
      </h1>

      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
        <button
          type="button"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
        >
          <Printer className="h-4 w-4 text-slate-500" />
          Imprimir Etiquetas
        </button>

        {onCategorias && (
          <button
            type="button"
            onClick={onCategorias}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <Tags className="h-4 w-4 text-slate-500" />
            Categorías
          </button>
        )}

        {onNuevoProducto && (
          <button
            type="button"
            onClick={onNuevoProducto}
            className="inline-flex items-center gap-2 rounded-xl bg-[#B82B6E] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#9d245d]"
          >
            <Plus className="h-4 w-4" />
            Nuevo producto
          </button>
        )}
      </div>
    </div>
  );
}
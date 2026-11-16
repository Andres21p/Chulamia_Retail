import { Printer, Plus } from "lucide-react";

type Props = {
  onNuevoProducto: () => void;
};

export default function InventarioHeader({
  onNuevoProducto,
}: Props) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <h1 className="font-serif text-3xl font-bold text-[#3B2936]">
        Catálogo e Inventario
      </h1>

      <div className="flex items-center gap-3">
        <button
          type="button"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
        >
          <Printer className="h-4 w-4 text-slate-500" />
          Imprimir Etiquetas
        </button>

        <button
          type="button"
          onClick={onNuevoProducto}
          className="inline-flex items-center gap-2 rounded-xl bg-[#B82B6E] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#9d245d]"
        >
          <Plus className="h-4 w-4" />
          Nuevo producto
        </button>
      </div>
    </div>
  );
}
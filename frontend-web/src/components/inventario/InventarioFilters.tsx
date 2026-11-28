import { Barcode, Filter } from "lucide-react";

type Props = {
  searchTerm: string;
  setSearchTerm: (valor: string) => void;
  soloBajoStock: boolean;
  setSoloBajoStock: (valor: boolean) => void;
  totalProductos: number;
  cargando: boolean;
};

export default function InventarioFilters({
  searchTerm,
  setSearchTerm,
  soloBajoStock,
  setSoloBajoStock,
  totalProductos,
  cargando,
}: Props) {
  return (
    <div className="mb-6 flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center">
      <div className="relative min-w-0 flex-1">
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4">
          <Barcode className="h-5 w-5 text-slate-400" />
        </div>

        <input
          type="text"
          placeholder="Escanear código de barras o buscar por nombre o SKU"
          className="block w-full rounded-xl border-0 bg-white py-3 pl-11 pr-4 text-slate-900 shadow-sm ring-1 ring-inset ring-slate-200 placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-[#B82B6E] sm:text-sm sm:leading-6"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={() => setSoloBajoStock(false)}
          className={`rounded-xl px-5 py-3 text-sm font-semibold shadow-sm transition ${
            !soloBajoStock
              ? "bg-[#B82B6E] text-white hover:bg-[#9d245d]"
              : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          Todos (
          {cargando ? (
            <span className="skeleton inline-block h-4 w-6 rounded align-middle" role="status" aria-label="Cargando cantidad" />
          ) : (
            totalProductos
          )}
          )
        </button>

        <button
          type="button"
          onClick={() => setSoloBajoStock(!soloBajoStock)}
          className={`inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold shadow-sm transition ${
            soloBajoStock
              ? "bg-[#B82B6E] text-white hover:bg-[#9d245d]"
              : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          <Filter className="h-4 w-4" />
          Bajo stock
        </button>
      </div>
    </div>
  );
}
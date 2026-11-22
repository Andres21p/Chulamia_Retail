import { Loader2 } from "lucide-react";
import type { Producto } from "../../types/inventario";
import InventarioRow from "./InventarioRow";

type Props = {
  productos: Producto[];
  cargando: boolean;
  onEditar?: (producto: Producto) => void; // sin ella no se muestra "Editar"
  onAjustarStock: (producto: Producto) => void;
};

export default function InventarioTable({
  productos,
  cargando,
  onEditar,
  onAjustarStock,
}: Props) {
  return (
    <div className="rounded-2xl bg-white p-2 shadow-sm ring-1 ring-slate-200">
      {cargando ? (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-[#B82B6E]" />
          Cargando catálogo e inventario...
        </div>
      ) : productos.length === 0 ? (
        <div className="py-16 text-center text-sm text-slate-500">
          No se encontraron productos con los filtros actuales.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full whitespace-nowrap text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                <th className="py-4 pr-3 pl-4">Producto</th>
                <th className="px-3 py-4">SKU</th>
                <th className="px-3 py-4">Stock</th>
                <th className="px-3 py-4">Precio</th>
                <th className="py-4 pr-4 pl-3 text-right">
                  Acciones
                </th>
              </tr>
            </thead>

            <tbody>
              {productos.map((producto) => (
                <InventarioRow
                  key={producto.id}
                  producto={producto}
                  onEditar={onEditar}
                  onAjustarStock={onAjustarStock}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
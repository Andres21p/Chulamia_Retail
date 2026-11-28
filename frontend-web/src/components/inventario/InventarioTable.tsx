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
    <div className="motion-enter min-w-0 rounded-2xl bg-white p-2 shadow-sm ring-1 ring-slate-200">
      {cargando ? (
        <div className="overflow-x-auto" role="status" aria-label="Cargando catálogo e inventario">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                <th className="py-4 pr-3 pl-4">Producto</th>
                <th className="px-3 py-4">SKU</th>
                <th className="px-3 py-4">Stock</th>
                <th className="px-3 py-4">Precio</th>
                <th className="py-4 pr-4 pl-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 6 }, (_, i) => (
                <tr key={i} className="motion-enter border-b border-slate-100 last:border-0" style={{ animationDelay: `${i * 45}ms` }}>
                  <td className="py-4 pl-4 pr-3">
                    <div className="flex items-center gap-4">
                      <div className="skeleton h-12 w-12 shrink-0 rounded-xl" />
                      <div className="min-w-0 flex-1">
                        <div className="skeleton h-4 w-3/4 rounded" />
                        <div className="skeleton mt-2 h-3 w-1/2 rounded" />
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-4"><div className="skeleton h-4 w-20 rounded" /></td>
                  <td className="px-3 py-4"><div className="skeleton h-6 w-24 rounded-full" /></td>
                  <td className="px-3 py-4"><div className="skeleton h-4 w-16 rounded" /></td>
                  <td className="py-4 pr-4 pl-3"><div className="skeleton ml-auto h-7 w-20 rounded-lg" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : productos.length === 0 ? (
        <div className="py-16 text-center text-sm text-slate-500">
          No se encontraron productos con los filtros actuales.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] whitespace-nowrap text-left text-sm">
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
import { PackagePlus } from "lucide-react";
import type { Producto } from "../../types/inventario";

type Props = {
  producto: Producto;
  onEditar?: (producto: Producto) => void; // sin ella no se muestra "Editar"
  onAjustarStock: (producto: Producto) => void;
};

export default function InventarioRow({
  producto,
  onEditar,
  onAjustarStock,
}: Props) {
  const iniciales = producto.nombre
    .split(" ")
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

  const isLowStock =
    producto.stockActual <= producto.stockMinimo;

  const isOverStock =
    producto.stockMaximo !== undefined &&
    producto.stockActual > producto.stockMaximo;


  return (
    <tr className="group border-b border-slate-100 last:border-0 transition-colors hover:bg-pink-50/30">
      <td className="py-4 pl-4 pr-3">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#F4E1DD] font-serif text-sm text-[#8C3A4B]">
            {iniciales}
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-900">
              {producto.nombre}
            </h3>

            <p className="mt-0.5 text-xs text-slate-500">
              {[
                producto.tono ? `Tono ${producto.tono}` : null,
                producto.presentacion,
                producto.categoriaNombre,
              ]
                .filter(Boolean)
                .join(" · ") || "Sin detalles"}
            </p>
          </div>
        </div>
      </td>

      <td className="px-3 py-4 text-sm font-medium text-slate-600">
        <div>{producto.sku}</div>

        {producto.codigoBarras && (
          <div className="text-[11px] text-slate-400">
            {producto.codigoBarras}
          </div>
        )}
      </td>

      <td className="px-3 py-4">
        <span
          className={`inline-flex items-center justify-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${
            isLowStock
              ? "bg-rose-50 text-rose-700 ring-rose-200"
              : isOverStock
                ? "bg-amber-50 text-amber-700 ring-amber-200"
                : "bg-white text-slate-600 ring-slate-200"
          }`}
        >
          {isLowStock
            ? `Bajo · ${producto.stockActual} uds.`
            : isOverStock
              ? `Sobrestock · ${producto.stockActual} uds.`
              : `${producto.stockActual} uds.`}
        </span>

        <div className="mt-1 pl-1 text-[11px] text-slate-400">
          Mín: {producto.stockMinimo}
          {producto.stockMaximo !== undefined && ` · Máx: ${producto.stockMaximo}`}
        </div>
      </td>

      <td className="px-3 py-4 text-sm font-bold text-slate-900">
        <div>${producto.precioNormal.toFixed(2)}</div>

        {producto.precioCosto !== undefined && (
          <div className="text-[11px] font-normal text-slate-400">
            Costo ${producto.precioCosto.toFixed(2)}
          </div>
        )}
      </td>

      <td className="py-4 pl-3 pr-4 text-right">
        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => onAjustarStock(producto)}
            title="Registrar entrada o merma de stock"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            <PackagePlus className="h-3.5 w-3.5 text-[#B82B6E]" />
            Stock
          </button>

          {onEditar && (
            <button
              type="button"
              onClick={() => onEditar(producto)}
              className="text-xs font-semibold text-[#8C3A4B] underline underline-offset-2 transition-colors hover:text-pink-900"
            >
              Editar
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}
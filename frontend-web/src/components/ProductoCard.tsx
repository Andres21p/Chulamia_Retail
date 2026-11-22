//Botones, Modales, Inputs, Badges
//src/components/ProductoCard.tsx

import type { Producto } from '../types/inventario';
import { StatusProducto } from './StatusProducto';

type Props = { 
  producto: Producto; // En minúscula por convención
  onAgregar: (id: string) => void; // los productos usan UUID
};

export function ProductoCard({ producto, onAgregar }: Props) {
  return (
    <article className="group flex flex-col justify-between w-full aspect-square max-w-sm rounded-2xl overflow-hidden border border-gray-100 bg-white shadow-md transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
      
      {/* Contenedor de la Imagen */}
      <div className="relative w-full h-44 bg-gray-50 overflow-hidden">
        {producto.fotoUrl ? (
          <img
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            src={producto.fotoUrl}
            alt={producto.nombre}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-slate-100 text-xs text-slate-400">
            Sin imagen
          </div>
        )}
      </div>

      {/* Información del Producto */}
      <div className="flex flex-1 flex-col p-4 justify-between">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-base font-bold tracking-tight text-slate-900 line-clamp-1">
              {producto.nombre}
            </h3>
            {/* Componente del estado que modificamos antes */}
            <StatusProducto estado={producto.estado} />
          </div>
          
          <p className="mt-1 text-xs text-slate-500">
            Categoria: <span className="font-medium text-slate-700">{producto.categoriaId}</span>
          </p>
          
          <p className="mt-2 text-sm text-slate-600 line-clamp-2">
            {producto.presentacion}
          </p>
        </div>

        {/* Footer de la Card: Precio y Acción */}
        <div className="mt-4 flex items-center justify-between pt-2 border-t border-slate-50">
          <span className="text-lg font-extrabold text-slate-900">
            ${producto.precioNormal.toFixed(2)}
          </span>

          {producto.estado === 'a_la_venta' && (
            <button 
              onClick={() => onAgregar(producto.id)}
              className="rounded-xl bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:-translate-y-0.5 hover:bg-teal-800 focus:outline-none focus:ring-4 focus:ring-teal-200"
            >
              Agregar
            </button>
          )}
        </div>
      </div>

    </article>
  );
}


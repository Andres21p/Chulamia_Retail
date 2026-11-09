import type { EstadoProducto } from '../types/inventario';
import { PlusCircleIcon } from 'lucide-react';

const estilos: Record<EstadoProducto, string> = {
  a_la_venta: 'bg-blue-100 text-blue-700',
  por_exhibir: 'bg-green-100 text-green-700',
  descontinuado: 'bg-gray-100 text-gray-700',
};

export function StatusProducto({ estado }: { estado: EstadoProducto }) {
  if (estado === 'descontinuado') {
    return null;
  }

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${estilos[estado]}`}>
      {estado === 'a_la_venta' && (
        <PlusCircleIcon className="mr-1 inline h-3 w-3" />
      )}

      {estado.replace('_', ' ')}
    </span>
  );
}

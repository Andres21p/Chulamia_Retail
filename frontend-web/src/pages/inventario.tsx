//Gestión de Productos, Categorías y Stock
// src/pages/inventario.tsx

import React, { useState } from 'react';
import { Barcode, Printer, Plus, Filter, MoreHorizontal } from 'lucide-react';
import { productosSimulados } from '../data/productos';
import type { Producto } from '../types/inventario';

type InventarioRowProps = {
  producto: Producto;
  onEditar: (id: string) => void;
};

export function InventarioRow({ producto, onEditar }: InventarioRowProps) {
  const iniciales = producto.nombre
    .split(' ')
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();

  const isLowStock = producto.stockMinimo < 10;
  const precioMostrar = producto.precioPromocional ?? producto.precioNormal;

  return (
    <tr className="group border-b border-slate-100 last:border-0 hover:bg-pink-50/30 transition-colors">
      <td className="py-4 pl-4 pr-3">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#F4E1DD] text-sm font-serif text-[#8C3A4B]">
            {iniciales}
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">{producto.nombre}</h3>
            {(producto.tono || producto.marca) && (
              <p className="mt-0.5 text-xs text-slate-500">
                {producto.tono ? `Tono ${producto.tono}` : ''} 
                {producto.tono && producto.marca ? ' · ' : ''}
                {producto.marca ? producto.marca : ''}
              </p>
            )}
          </div>
        </div>
      </td>
      <td className="py-4 px-3 text-sm text-slate-600 font-medium">
        {producto.sku}
      </td>
      <td className="py-4 px-3">
        <span
          className={`inline-flex items-center justify-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${
            isLowStock
              ? 'bg-rose-50 text-rose-700 ring-rose-200'
              : 'bg-white text-slate-600 ring-slate-200'
          }`}
        >
          {isLowStock ? `Bajo · ${producto.stockMinimo}` : producto.stockMinimo}
        </span>
      </td>
      <td className="py-4 px-3 text-sm font-bold text-slate-900">
        ${precioMostrar.toFixed(2)}
      </td>
      <td className="py-4 pl-3 pr-4 text-right">
        <div className="flex items-center justify-end gap-3">
          <button
            onClick={() => onEditar(producto.id)}
            className="text-xs font-semibold text-[#8C3A4B] underline underline-offset-2 hover:text-pink-900 transition-colors"
          >
            Editar
          </button>
          <button className="text-slate-400 hover:text-slate-700 transition-colors">
            <MoreHorizontal className="h-5 w-5" />
          </button>
        </div>
      </td>
    </tr>
  );
}

export const InventarioPage: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');

  const handleEditar = (id: string) => {
    alert(`Editando producto ID: ${id}`);
  };

  return (
    <div className="min-h-screen bg-[#FDF9FA] font-sans">
      <main className="mx-auto max-w-7xl px-6 py-8">
        
        {/* Encabezado */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="font-serif text-3xl font-bold text-[#3B2936]">
            Catálogo e Inventario
          </h1>
          <div className="flex items-center gap-3">
            <button className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50">
              <Printer className="h-4 w-4 text-slate-500" />
              Imprimir Etiquetas
            </button>
            <button className="inline-flex items-center gap-2 rounded-xl bg-[#B82B6E] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#9d245d]">
              <Plus className="h-4 w-4" />
              Nuevo producto
            </button>
          </div>
        </div>

        {/* Barra de Búsqueda y Filtros */}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4">
              <Barcode className="h-5 w-5 text-slate-400" />
            </div>
            <input
              type="text"
              placeholder="Escanear código de barras o buscar por nombre o SKU"
              className="block w-full rounded-xl border-0 py-3 pl-11 pr-4 text-slate-900 shadow-sm ring-1 ring-inset ring-slate-200 placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-[#B82B6E] sm:text-sm sm:leading-6 bg-white"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-3">
            <button className="rounded-xl bg-[#B82B6E] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#9d245d]">
              Todos (142)
            </button>
            <button className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50">
              <Filter className="h-4 w-4 text-slate-500" />
              Filtrar
            </button>
          </div>
        </div>

        {/* Contenedor de la Tabla */}
        <div className="rounded-2xl bg-white p-2 shadow-sm ring-1 ring-slate-200">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                  <th className="py-4 pl-4 pr-3">Producto</th>
                  <th className="py-4 px-3">SKU</th>
                  <th className="py-4 px-3">Stock</th>
                  <th className="py-4 px-3">Precio</th>
                  <th className="py-4 pl-3 pr-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {productosSimulados.map((producto) => (
                  <InventarioRow
                    key={producto.id}
                    producto={producto}
                    onEditar={handleEditar}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </main>
    </div>
  );
};

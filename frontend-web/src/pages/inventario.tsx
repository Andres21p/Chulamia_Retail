import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Barcode,
  Printer,
  Plus,
  Filter,
  PackagePlus,
  X,
  Loader2,
} from 'lucide-react';
import type {
  EstadoProducto,
  Producto,
  ProductoFormInput,
  TipoMovimiento,
} from '../types/inventario';
import {
  actualizarProducto,
  crearProducto,
  obtenerInventarioConExistencias,
  registrarMovimientoStock,
} from '../services/inventarioApi';

// UUIDs semilla de prueba (cuando conectes login, tómalos de useAuthStore)
const SUCURSAL_ID = '11111111-1111-1111-1111-111111111111';
const USUARIO_ID = '22222222-2222-2222-2222-222222222222';
const CATEGORIA_DEFAULT_ID = '33333333-3333-3333-3333-333333333333';

type InventarioRowProps = {
  producto: Producto;
  onEditar: (producto: Producto) => void;
  onAjustarStock: (producto: Producto) => void;
};

export function InventarioRow({
  producto,
  onEditar,
  onAjustarStock,
}: InventarioRowProps) {
  const iniciales = producto.nombre
    .split(' ')
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();

  const isLowStock = producto.stockActual <= producto.stockMinimo;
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
            <p className="mt-0.5 text-xs text-slate-500">
              {[
                producto.tono ? `Tono ${producto.tono}` : null,
                producto.presentacion,
                producto.categoriaNombre,
              ]
                .filter(Boolean)
                .join(' · ') || 'Sin detalles'}
            </p>
          </div>
        </div>
      </td>
      <td className="py-4 px-3 text-sm text-slate-600 font-medium">
        <div>{producto.sku}</div>
        {producto.codigoBarras && (
          <div className="text-[11px] text-slate-400">{producto.codigoBarras}</div>
        )}
      </td>
      <td className="py-4 px-3">
        <span
          className={`inline-flex items-center justify-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${
            isLowStock
              ? 'bg-rose-50 text-rose-700 ring-rose-200'
              : 'bg-white text-slate-600 ring-slate-200'
          }`}
        >
          {isLowStock
            ? `Bajo · ${producto.stockActual} uds.`
            : `${producto.stockActual} uds.`}
        </span>
        <div className="mt-1 pl-1 text-[11px] text-slate-400">
          Mín: {producto.stockMinimo}
        </div>
      </td>
      <td className="py-4 px-3 text-sm font-bold text-slate-900">
        <div>${precioMostrar.toFixed(2)}</div>
        {producto.precioPromocional !== undefined && (
          <div className="text-[11px] font-normal text-slate-400 line-through">
            ${producto.precioNormal.toFixed(2)}
          </div>
        )}
      </td>
      <td className="py-4 pl-3 pr-4 text-right">
        <div className="flex items-center justify-end gap-3">
          <button
            onClick={() => onAjustarStock(producto)}
            title="Registrar entrada o merma de stock"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <PackagePlus className="h-3.5 w-3.5 text-[#B82B6E]" />
            Stock
          </button>
          <button
            onClick={() => onEditar(producto)}
            className="text-xs font-semibold text-[#8C3A4B] underline underline-offset-2 hover:text-pink-900 transition-colors"
          >
            Editar
          </button>
        </div>
      </td>
    </tr>
  );
}

const FORM_INICIAL: ProductoFormInput = {
  categoriaId: CATEGORIA_DEFAULT_ID,
  sku: '',
  codigoBarras: '',
  nombre: '',
  tono: '',
  presentacion: '',
  precioNormal: 0,
  precioPromocional: undefined,
  stockMinimo: 5,
  fotoUrl: '',
  estado: 'a_la_venta',
};

export const InventarioPage: React.FC = () => {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [errorGlobal, setErrorGlobal] = useState('');

  // Filtros
  const [searchTerm, setSearchTerm] = useState('');
  const [soloBajoStock, setSoloBajoStock] = useState(false);

  // Modal Crear / Editar Producto
  const [modalProductoAbierto, setModalProductoAbierto] = useState(false);
  const [productoEditando, setProductoEditando] = useState<Producto | null>(null);
  const [formProducto, setFormProducto] = useState<ProductoFormInput>(FORM_INICIAL);
  const [guardandoProducto, setGuardandoProducto] = useState(false);
  const [errorModalProducto, setErrorModalProducto] = useState('');

  // Modal Movimiento de Stock
  const [productoStock, setProductoStock] = useState<Producto | null>(null);
  const [tipoMovimiento, setTipoMovimiento] = useState<TipoMovimiento>('entrada');
  const [cantidadMovimiento, setCantidadMovimiento] = useState<number>(1);
  const [motivoMovimiento, setMotivoMovimiento] = useState('');
  const [guardandoStock, setGuardandoStock] = useState(false);
  const [errorModalStock, setErrorModalStock] = useState('');

  const cargarDatos = useCallback(async () => {
    try {
      setCargando(true);
      setErrorGlobal('');
      const lista = await obtenerInventarioConExistencias(SUCURSAL_ID);
      setProductos(lista);
    } catch (err) {
      setErrorGlobal(
        err instanceof Error ? err.message : 'No se pudo cargar el inventario.'
      );
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargarDatos();
  }, [cargarDatos]);

  // Categorías detectadas dinámicamente desde los productos cargados + categoría semilla
  const categoriasDisponibles = useMemo(() => {
    const mapa = new Map<string, string>();
    mapa.set(CATEGORIA_DEFAULT_ID, 'Labiales (General)');
    for (const p of productos) {
      if (p.categoriaId && p.categoriaNombre) {
        mapa.set(p.categoriaId, p.categoriaNombre);
      }
    }
    return Array.from(mapa.entries()).map(([id, nombre]) => ({ id, nombre }));
  }, [productos]);

  // Filtrado local instantáneo
  const productosFiltrados = useMemo(() => {
    const termino = searchTerm.trim().toLowerCase();
    return productos.filter((p) => {
      if (soloBajoStock && p.stockActual > p.stockMinimo) return false;
      if (!termino) return true;
      return (
        p.nombre.toLowerCase().includes(termino) ||
        p.sku.toLowerCase().includes(termino) ||
        (p.codigoBarras && p.codigoBarras.toLowerCase().includes(termino))
      );
    });
  }, [productos, searchTerm, soloBajoStock]);

  const abrirModalNuevo = () => {
    setProductoEditando(null);
    setFormProducto(FORM_INICIAL);
    setErrorModalProducto('');
    setModalProductoAbierto(true);
  };

  const abrirModalEditar = (producto: Producto) => {
    setProductoEditando(producto);
    setFormProducto({
      categoriaId: producto.categoriaId,
      sku: producto.sku,
      codigoBarras: producto.codigoBarras ?? '',
      nombre: producto.nombre,
      tono: producto.tono ?? '',
      presentacion: producto.presentacion ?? '',
      precioNormal: producto.precioNormal,
      precioPromocional: producto.precioPromocional,
      stockMinimo: producto.stockMinimo,
      fotoUrl: producto.fotoUrl ?? '',
      estado: producto.estado,
    });
    setErrorModalProducto('');
    setModalProductoAbierto(true);
  };

  const handleGuardarProducto = async (e: React.FormEvent) => {
    e.preventDefault();
    setGuardandoProducto(true);
    setErrorModalProducto('');

    try {
      if (productoEditando) {
        await actualizarProducto(productoEditando.id, formProducto);
      } else {
        await crearProducto(formProducto);
      }
      setModalProductoAbierto(false);
      await cargarDatos();
    } catch (err) {
      setErrorModalProducto(
        err instanceof Error ? err.message : 'Error al guardar el producto.'
      );
    } finally {
      setGuardandoProducto(false);
    }
  };

  const abrirModalStock = (producto: Producto) => {
    setProductoStock(producto);
    setTipoMovimiento('entrada');
    setCantidadMovimiento(1);
    setMotivoMovimiento('');
    setErrorModalStock('');
  };

  const handleGuardarStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productoStock) return;

    setGuardandoStock(true);
    setErrorModalStock('');

    try {
      const cantidadFinal =
        tipoMovimiento === 'merma'
          ? -Math.abs(cantidadMovimiento)
          : tipoMovimiento === 'entrada'
            ? Math.abs(cantidadMovimiento)
            : cantidadMovimiento;

      await registrarMovimientoStock({
        productoId: productoStock.id,
        sucursalId: SUCURSAL_ID,
        usuarioId: USUARIO_ID,
        tipo: tipoMovimiento,
        cantidad: cantidadFinal,
        motivo: motivoMovimiento.trim() || undefined,
      });

      setProductoStock(null);
      await cargarDatos();
    } catch (err) {
      setErrorModalStock(
        err instanceof Error ? err.message : 'Error al registrar movimiento.'
      );
    } finally {
      setGuardandoStock(false);
    }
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
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              <Printer className="h-4 w-4 text-slate-500" />
              Imprimir Etiquetas
            </button>
            <button
              type="button"
              onClick={abrirModalNuevo}
              className="inline-flex items-center gap-2 rounded-xl bg-[#B82B6E] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#9d245d]"
            >
              <Plus className="h-4 w-4" />
              Nuevo producto
            </button>
          </div>
        </div>

        {errorGlobal && (
          <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
            {errorGlobal}
          </div>
        )}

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
            <button
              type="button"
              onClick={() => setSoloBajoStock(false)}
              className={`rounded-xl px-5 py-3 text-sm font-semibold shadow-sm transition ${
                !soloBajoStock
                  ? 'bg-[#B82B6E] text-white hover:bg-[#9d245d]'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              Todos ({productos.length})
            </button>
            <button
              type="button"
              onClick={() => setSoloBajoStock((prev) => !prev)}
              className={`inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold shadow-sm transition ${
                soloBajoStock
                  ? 'bg-[#B82B6E] text-white hover:bg-[#9d245d]'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Filter className="h-4 w-4" />
              Bajo stock
            </button>
          </div>
        </div>

        {/* Contenedor de la Tabla */}
        <div className="rounded-2xl bg-white p-2 shadow-sm ring-1 ring-slate-200">
          {cargando ? (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin text-[#B82B6E]" />
              Cargando catálogo e inventario...
            </div>
          ) : productosFiltrados.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-500">
              No se encontraron productos con los filtros actuales.
            </div>
          ) : (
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
                  {productosFiltrados.map((producto) => (
                    <InventarioRow
                      key={producto.id}
                      producto={producto}
                      onEditar={abrirModalEditar}
                      onAjustarStock={abrirModalStock}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* MODAL: NUEVO / EDITAR PRODUCTO */}
      {modalProductoAbierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-serif text-xl font-bold text-[#3B2936]">
                {productoEditando ? 'Editar Producto' : 'Nuevo Producto'}
              </h2>
              <button
                onClick={() => setModalProductoAbierto(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {errorModalProducto && (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
                {errorModalProducto}
              </div>
            )}

            <form onSubmit={handleGuardarProducto} className="space-y-4">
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
                      setFormProducto({ ...formProducto, nombre: e.target.value })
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
                      setFormProducto({ ...formProducto, categoriaId: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#B82B6E] focus:outline-none"
                  >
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
                      setFormProducto({ ...formProducto, sku: e.target.value })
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
                    value={formProducto.codigoBarras ?? ''}
                    onChange={(e) =>
                      setFormProducto({ ...formProducto, codigoBarras: e.target.value })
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
                    value={formProducto.tono ?? ''}
                    onChange={(e) =>
                      setFormProducto({ ...formProducto, tono: e.target.value })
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
                    value={formProducto.presentacion ?? ''}
                    onChange={(e) =>
                      setFormProducto({ ...formProducto, presentacion: e.target.value })
                    }
                    placeholder="Ej. 4.5 g"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#B82B6E] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Precio Normal *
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
                    Precio Promo
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formProducto.precioPromocional ?? ''}
                    onChange={(e) =>
                      setFormProducto({
                        ...formProducto,
                        precioPromocional:
                          e.target.value === '' ? undefined : Number(e.target.value),
                      })
                    }
                    placeholder="Opcional"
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
              </div>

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
                  onClick={() => setModalProductoAbierto(false)}
                  disabled={guardandoProducto}
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardandoProducto}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#B82B6E] px-5 py-2 text-sm font-semibold text-white hover:bg-[#9d245d] disabled:opacity-50"
                >
                  {guardandoProducto && <Loader2 className="h-4 w-4 animate-spin" />}
                  {guardandoProducto ? 'Guardando...' : 'Guardar producto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: MOVIMIENTO DE INVENTARIO (ENTRADA / AJUSTE / MERMA) */}
      {productoStock && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-serif text-xl font-bold text-[#3B2936]">
                  Movimiento de Stock
                </h2>
                <p className="text-xs text-slate-500">
                  {productoStock.nombre} · Actual: {productoStock.stockActual} uds.
                </p>
              </div>
              <button
                onClick={() => setProductoStock(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {errorModalStock && (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
                {errorModalStock}
              </div>
            )}

            <form onSubmit={handleGuardarStock} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Tipo de movimiento
                </label>
                <select
                  value={tipoMovimiento}
                  onChange={(e) => setTipoMovimiento(e.target.value as TipoMovimiento)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#B82B6E] focus:outline-none"
                >
                  <option value="entrada">Entrada de mercancía (+)</option>
                  <option value="merma">Merma / Producto dañado (-)</option>
                  <option value="ajuste">Ajuste de inventario (+/-)</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Cantidad
                </label>
                <input
                  type="number"
                  required
                  min={tipoMovimiento === 'ajuste' ? undefined : 1}
                  value={cantidadMovimiento}
                  onChange={(e) => setCantidadMovimiento(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#B82B6E] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Motivo (Opcional)
                </label>
                <input
                  type="text"
                  value={motivoMovimiento}
                  onChange={(e) => setMotivoMovimiento(e.target.value)}
                  placeholder="Ej. Surtido de proveedor o conteo físico"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#B82B6E] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setProductoStock(null)}
                  disabled={guardandoStock}
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardandoStock}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#B82B6E] px-5 py-2 text-sm font-semibold text-white hover:bg-[#9d245d] disabled:opacity-50"
                >
                  {guardandoStock && <Loader2 className="h-4 w-4 animate-spin" />}
                  {guardandoStock ? 'Registrando...' : 'Aplicar movimiento'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
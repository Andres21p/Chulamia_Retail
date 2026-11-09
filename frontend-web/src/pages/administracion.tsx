import { useEffect, useState } from 'react';
import { productosSimulados, categoriasSimuladas, existenciasSimuladas } from '../data/productos';
import { ventasSimuladas } from '../data/venta';
import { obtenerStatsDashboard, obtenerProductosTopVentas } from '../services/ventaApi';
import { obtenerResumenCategorias } from '../services/inventarioApi';
import type { DashboardStats, ProductoTopVentas } from '../types/venta';
import type { CategoriaResumen } from '../types/inventario';

// Cálculo dinámico utilizando los datos simulados de src/data/
function calcularDatosLocales() {
  const ventasCompletadas = ventasSimuladas.filter((v) => v.estado === 'completada');

  // 1. Métricas generales
  const ventasDelDia = ventasCompletadas.reduce((acc, v) => acc + v.total, 0);
  const ticketsCount = ventasCompletadas.length;

  // Conteo de stock crítico (productos cuya existencia es <= stockMinimo)
  const stockCriticoCount = existenciasSimuladas.filter((exist) => {
    const prod = productosSimulados.find((p) => p.id === exist.productoId);
    return prod && exist.cantidad <= prod.stockMinimo;
  }).length;

  // 2. Ranking de productos más vendidos
  const rankingMap: Record<string, { unidades: number; total: number; productoId: string }> = {};

  ventasCompletadas.forEach((v) => {
    v.items.forEach((item) => {
      if (!rankingMap[item.productoId]) {
        rankingMap[item.productoId] = { unidades: 0, total: 0, productoId: item.productoId };
      }
      rankingMap[item.productoId].unidades += item.cantidad;
      rankingMap[item.productoId].total += item.totalLinea;
    });
  });

  const productosTop: ProductoTopVentas[] = Object.values(rankingMap)
    .map((item) => {
      const prod = productosSimulados.find((p) => p.id === item.productoId);
      const nombre = prod ? prod.nombre : 'Producto Desconocido';
      const palabras = nombre.split(' ');
      const iniciales = palabras.length >= 2
        ? `${palabras[0][0]}${palabras[1][0]}`.toUpperCase()
        : nombre.substring(0, 2).toUpperCase();

      return {
        id: item.productoId,
        iniciales,
        nombre,
        sku: prod ? prod.sku : 'SKU-000',
        unidadesVendidas: item.unidades,
        totalMonto: item.total,
      };
    })
    .sort((a, b) => b.unidadesVendidas - a.unidadesVendidas);

  // 3. Resumen de participación por categoría
  const catVentasMap: Record<string, number> = {};
  let totalUnidadesVendidas = 0;

  ventasCompletadas.forEach((v) => {
    v.items.forEach((item) => {
      const prod = productosSimulados.find((p) => p.id === item.productoId);
      if (prod) {
        catVentasMap[prod.categoriaId] = (catVentasMap[prod.categoriaId] || 0) + item.cantidad;
        totalUnidadesVendidas += item.cantidad;
      }
    });
  });

  const categorias: CategoriaResumen[] = categoriasSimuladas
    .filter((cat) => cat.activa)
    .map((cat) => {
      const udsCat = catVentasMap[cat.id] || 0;
      const porcentaje = totalUnidadesVendidas > 0
        ? Math.round((udsCat / totalUnidadesVendidas) * 100)
        : 0;

      return {
        id: cat.id,
        nombre: cat.nombre,
        porcentaje,
      };
    })
    .sort((a, b) => b.porcentaje - a.porcentaje);

  return {
    stats: {
      ventasDelDia,
      ticketsCount,
      stockCriticoCount,
    },
    categorias,
    productosTop,
  };
}

export function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats>({ ventasDelDia: 0, ticketsCount: 0, stockCriticoCount: 0 });
  const [categorias, setCategorias] = useState<CategoriaResumen[]>([]);
  const [productosTop, setProductosTop] = useState<ProductoTopVentas[]>([]);
  const [cargando, setCargando] = useState<boolean>(true);

  useEffect(() => {
    async function cargarMetricas() {
      try {
        setCargando(true);
        // Intentar obtener desde las APIs
        const [statsRes, categoriasRes, topRes] = await Promise.all([
          obtenerStatsDashboard(),
          obtenerResumenCategorias(),
          obtenerProductosTopVentas(),
        ]);

        setStats(statsRes);
        setCategorias(categoriasRes);
        setProductosTop(topRes);
      } catch {
        // Fallback: Si no hay servidor respondiendo, cargar directamente desde src/data
        const datosLocales = calcularDatosLocales();
        setStats(datosLocales.stats);
        setCategorias(datosLocales.categorias);
        setProductosTop(datosLocales.productosTop);
      } finally {
        setCargando(false);
      }
    }

    void cargarMetricas();
  }, []);

  // Uso explícito del estado 'cargando' (Elimina el error de ESLint)
  if (cargando) {
    return (
      <div className="flex min-h-[calc(100vh-80px)] items-center justify-center bg-[#FFF9F9]">
        <p className="text-xs font-semibold tracking-wider text-pink-700 uppercase animate-pulse">
          Cargando Dashboard Operativo...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFF9F9] font-sans text-slate-800">

      <main className="mx-auto max-w-7xl px-8 py-8">
        <h1 className="mb-6 font-serif text-3xl font-bold text-[#2A1E24]">
          Dashboard Operativo
        </h1>

        {/* Tarjetas KPI Superiores */}
        <section className="grid grid-cols-1 gap-6 md:grid-cols-3">
          
          <div className="rounded-2xl border border-pink-100/70 bg-white p-6 shadow-2xs">
            <p className="text-xs font-medium text-slate-400">Ventas del día</p>
            <h2 className="mt-2 font-serif text-3xl font-extrabold text-[#962A4E] sm:text-4xl">
              ${stats.ventasDelDia.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
            </h2>
          </div>

          <div className="rounded-2xl border border-pink-100/70 bg-white p-6 shadow-2xs">
            <p className="text-xs font-medium text-slate-400">Tickets</p>
            <h2 className="mt-2 font-serif text-3xl font-extrabold text-[#962A4E] sm:text-4xl">
              {stats.ticketsCount}
            </h2>
          </div>

          <div className="rounded-2xl border border-pink-100/70 bg-white p-6 shadow-2xs">
            <p className="text-xs font-medium text-slate-400">Stock crítico</p>
            <h2 className="mt-2 font-serif text-3xl font-extrabold text-[#962A4E] sm:text-4xl">
              {stats.stockCriticoCount} <span className="font-serif text-2xl font-bold">productos</span>
            </h2>
          </div>

        </section>

        {/* Categorías + Tabla de Productos */}
        <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          
          {/* Categorías */}
          <div className="rounded-2xl border border-pink-100/70 bg-white p-6 shadow-2xs lg:col-span-4">
            <h3 className="font-serif text-xl font-bold text-[#2A1E24]">
              Resumen por categoría
            </h3>

            <div className="mt-6 space-y-5">
              {categorias.map((cat) => (
                <div key={cat.id} className="space-y-2">
                  <div className="flex justify-between text-xs font-semibold text-slate-700">
                    <span>{cat.nombre}</span>
                    <span className="text-slate-400">· {cat.porcentaje}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-pink-100/60">
                    <div
                      className="h-full rounded-full bg-[#D62866] transition-all duration-500"
                      style={{ width: `${cat.porcentaje}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Tabla de Productos Más Vendidos */}
          <div className="rounded-2xl border border-pink-100/70 bg-white p-6 shadow-2xs lg:col-span-8">
            <h3 className="mb-6 font-serif text-xl font-bold text-[#2A1E24]">
              Productos más vendidos
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-pink-100/80 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                    <th className="pb-3.5 pl-2">PRODUCTO</th>
                    <th className="pb-3.5">SKU</th>
                    <th className="pb-3.5 text-center">UDS</th>
                    <th className="pb-3.5 text-right pr-2">TOTAL</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-pink-50/70">
                  {productosTop.map((prod) => (
                    <tr key={prod.id} className="group hover:bg-pink-50/20 transition-colors">
                      <td className="py-3.5 pl-2">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F6DDD6] font-serif text-xs font-bold text-[#83382B]">
                            {prod.iniciales}
                          </div>
                          <span className="font-bold text-slate-900">
                            {prod.nombre}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 font-mono text-xs text-slate-400">
                        {prod.sku}
                      </td>
                      <td className="py-3.5 text-center font-medium text-slate-600">
                        {prod.unidadesVendidas}
                      </td>
                      <td className="py-3.5 text-right pr-2 font-bold text-slate-900">
                        ${prod.totalMonto.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

          </div>

        </section>

      </main>
    </div>
  );
}

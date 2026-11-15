//Configuración cliente HTTP base
// src/services/inventarioApi.ts

import type {
  CategoriaResumen,
  EstadoProducto,
  MovimientoInventarioInput,
  Producto,
  ProductoFormInput,
} from '../types/inventario';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

interface ProductoApiRow {
  id: string;
  categoria_id: string;
  categoria_nombre?: string;
  sku: string;
  codigo_barras: string | null;
  nombre: string;
  tono: string | null;
  presentacion: string | null;
  precio_normal: number;
  precio_promocional: number | null;
  stock_minimo: number;
  foto_url: string | null;
  estado: EstadoProducto;
  descontinuado_en: string | null;
  creado_en: string;
  actualizado_en: string;
}

interface ExistenciaApiRow {
  producto_id: string;
  cantidad: number;
}

function mapearProducto(row: ProductoApiRow, stockActual = 0): Producto {
  return {
    id: row.id,
    categoriaId: row.categoria_id,
    categoriaNombre: row.categoria_nombre,
    sku: row.sku,
    codigoBarras: row.codigo_barras ?? undefined,
    nombre: row.nombre,
    tono: row.tono ?? undefined,
    presentacion: row.presentacion ?? undefined,
    precioNormal: Number(row.precio_normal),
    precioPromocional:
      row.precio_promocional !== null ? Number(row.precio_promocional) : undefined,
    stockMinimo: Number(row.stock_minimo),
    stockActual,
    fotoUrl: row.foto_url ?? undefined,
    estado: row.estado,
    descontinuadoEn: row.descontinuado_en ?? undefined,
    creadoEn: row.creado_en,
    actualizadoEn: row.actualizado_en,
  };
}

async function manejarRespuesta<T>(respuesta: Response): Promise<T> {
  if (respuesta.status === 204) return undefined as T;
  const datos = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) {
    throw new Error(datos.mensaje || 'Error de comunicación con el servidor.');
  }
  return datos as T;
}

export async function obtenerInventarioConExistencias(
  sucursalId: string
): Promise<Producto[]> {
  const [resProductos, resExistencias] = await Promise.all([
    fetch(`${API_URL}/productos`),
    fetch(`${API_URL}/inventario/${sucursalId}`),
  ]);

  const productosApi = await manejarRespuesta<ProductoApiRow[]>(resProductos);
  const existenciasApi = await manejarRespuesta<ExistenciaApiRow[]>(resExistencias);

  const mapaStock = new Map<string, number>();
  for (const item of existenciasApi) {
    mapaStock.set(item.producto_id, Number(item.cantidad));
  }

  return productosApi.map((p) => mapearProducto(p, mapaStock.get(p.id) ?? 0));
}

export async function obtenerResumenCategorias(): Promise<CategoriaResumen[]> {
  const respuesta = await fetch(`${API_URL}/productos`);
  const productos = await manejarRespuesta<ProductoApiRow[]>(respuesta);

  if (productos.length === 0) return [];

  const conteo = new Map<string, { nombre: string; total: number }>();

  for (const p of productos) {
    const actual = conteo.get(p.categoria_id);
    if (actual) {
      actual.total += 1;
    } else {
      conteo.set(p.categoria_id, {
        nombre: p.categoria_nombre || 'Sin categoría',
        total: 1,
      });
    }
  }

  return Array.from(conteo.entries()).map(([id, info]) => ({
    id,
    nombre: info.nombre,
    porcentaje: Math.round((info.total / productos.length) * 100),
  }));
}

export async function crearProducto(datos: ProductoFormInput): Promise<Producto> {
  const respuesta = await fetch(`${API_URL}/productos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      categoria_id: datos.categoriaId,
      sku: datos.sku,
      codigo_barras: datos.codigoBarras || null,
      nombre: datos.nombre,
      tono: datos.tono || null,
      presentacion: datos.presentacion || null,
      precio_normal: datos.precioNormal,
      precio_promocional: datos.precioPromocional ?? null,
      stock_minimo: datos.stockMinimo,
      foto_url: datos.fotoUrl || null,
      estado: datos.estado,
    }),
  });

  const resultado = await manejarRespuesta<{ producto: ProductoApiRow }>(respuesta);
  return mapearProducto(resultado.producto, 0);
}

export async function actualizarProducto(
  id: string,
  datos: ProductoFormInput
): Promise<Producto> {
  const respuesta = await fetch(`${API_URL}/productos/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      categoria_id: datos.categoriaId,
      sku: datos.sku,
      codigo_barras: datos.codigoBarras || null,
      nombre: datos.nombre,
      tono: datos.tono || null,
      presentacion: datos.presentacion || null,
      precio_normal: datos.precioNormal,
      precio_promocional: datos.precioPromocional ?? null,
      stock_minimo: datos.stockMinimo,
      foto_url: datos.fotoUrl || null,
      estado: datos.estado,
    }),
  });

  const resultado = await manejarRespuesta<{ producto: ProductoApiRow }>(respuesta);
  return mapearProducto(resultado.producto, 0);
}

export async function registrarMovimientoStock(
  movimiento: MovimientoInventarioInput
): Promise<{ movimiento_id: string; cantidad_actual: number }> {
  const respuesta = await fetch(`${API_URL}/inventario/movimientos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      producto_id: movimiento.productoId,
      sucursal_id: movimiento.sucursalId,
      usuario_id: movimiento.usuarioId,
      tipo: movimiento.tipo,
      cantidad: movimiento.cantidad,
      motivo: movimiento.motivo || undefined,
    }),
  });

  return manejarRespuesta(respuesta);
}

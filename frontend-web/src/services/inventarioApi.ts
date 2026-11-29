//Configuración cliente HTTP base
// src/services/inventarioApi.ts

import type {
  Categoria,
  CategoriaFormInput,
  EstadoProducto,
  MovimientoInventarioInput,
  Producto,
  ProductoFormInput,
} from '../types/inventario';

import { API_BASE as API_URL, apiFetch } from './http';

interface ProductoApiRow {
  id: string;
  categoria_id: string;
  categoria_nombre?: string;
  sku: string;
  codigo_barras: string | null;
  nombre: string;
  tono: string | null;
  presentacion: string | null;
  precio_costo?: number; // el backend no lo envía a los cajeros
  precio_normal: number;
  precio_promocional: number | null;
  stock_minimo: number;
  stock_maximo: number | null;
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
    precioCosto: row.precio_costo != null ? Number(row.precio_costo) : undefined,
    precioNormal: Number(row.precio_normal),
    precioPromocional:
      row.precio_promocional !== null ? Number(row.precio_promocional) : undefined,
    stockMinimo: Number(row.stock_minimo),
    stockMaximo: row.stock_maximo != null ? Number(row.stock_maximo) : undefined,
    stockActual,
    fotoUrl: row.foto_url ?? undefined,
    estado: row.estado,
    descontinuadoEn: row.descontinuado_en ?? undefined,
    creadoEn: row.creado_en,
    actualizadoEn: row.actualizado_en,
  };
}

// Error del API que trae un código para reaccionar (ej. SOBRESTOCK, PROVEEDOR_DISTINTO)
export class ApiError extends Error {
  readonly codigo?: string;
  readonly datos: Record<string, unknown>;

  constructor(mensaje: string, datos: Record<string, unknown>) {
    super(mensaje);
    this.codigo = typeof datos.codigo === 'string' ? datos.codigo : undefined;
    this.datos = datos;
  }
}

async function manejarRespuesta<T>(respuesta: Response): Promise<T> {
  if (respuesta.status === 204) return undefined as T;
  const datos = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) {
    throw new ApiError(datos.mensaje || 'Error de comunicación con el servidor.', datos);
  }
  return datos as T;
}

export async function obtenerInventarioConExistencias(
  sucursalId: string
): Promise<Producto[]> {
  const [resProductos, resExistencias] = await Promise.all([
    apiFetch(`${API_URL}/productos`),
    apiFetch(`${API_URL}/inventario/${sucursalId}`),
  ]);

  const productosApi = await manejarRespuesta<ProductoApiRow[]>(resProductos);
  const existenciasApi = await manejarRespuesta<ExistenciaApiRow[]>(resExistencias);

  const mapaStock = new Map<string, number>();
  for (const item of existenciasApi) {
    mapaStock.set(item.producto_id, Number(item.cantidad));
  }

  return productosApi.map((p) => mapearProducto(p, mapaStock.get(p.id) ?? 0));
}

// ---------- Categorías ----------

export async function obtenerCategorias(): Promise<Categoria[]> {
  const respuesta = await apiFetch(`${API_URL}/categorias`);
  return manejarRespuesta<Categoria[]>(respuesta);
}

export async function crearCategoria(datos: CategoriaFormInput): Promise<Categoria> {
  const respuesta = await apiFetch(`${API_URL}/categorias`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(datos),
  });

  const resultado = await manejarRespuesta<{ categoria: Categoria }>(respuesta);
  return resultado.categoria;
}

export async function actualizarCategoria(
  id: string,
  datos: CategoriaFormInput
): Promise<Categoria> {
  const respuesta = await apiFetch(`${API_URL}/categorias/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(datos),
  });

  const resultado = await manejarRespuesta<{ categoria: Categoria }>(respuesta);
  return resultado.categoria;
}


export async function crearProducto(datos: ProductoFormInput): Promise<Producto> {
  const respuesta = await apiFetch(`${API_URL}/productos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      categoria_id: datos.categoriaId,
      sku: datos.sku,
      codigo_barras: datos.codigoBarras || null,
      nombre: datos.nombre,
      tono: datos.tono || null,
      presentacion: datos.presentacion || null,
      precio_costo: datos.precioCosto,
      precio_normal: datos.precioNormal,
      precio_promocional: null, // no hay promociones por ahora
      stock_minimo: datos.stockMinimo,
      stock_maximo: datos.stockMaximo ?? null,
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
  const respuesta = await apiFetch(`${API_URL}/productos/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      categoria_id: datos.categoriaId,
      sku: datos.sku,
      codigo_barras: datos.codigoBarras || null,
      nombre: datos.nombre,
      tono: datos.tono || null,
      presentacion: datos.presentacion || null,
      precio_costo: datos.precioCosto,
      precio_normal: datos.precioNormal,
      precio_promocional: null, // no hay promociones por ahora
      stock_minimo: datos.stockMinimo,
      stock_maximo: datos.stockMaximo ?? null,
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
  const respuesta = await apiFetch(`${API_URL}/inventario/movimientos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      producto_id: movimiento.productoId,
      sucursal_id: movimiento.sucursalId,
      tipo: movimiento.tipo,
      cantidad: movimiento.cantidad,
      motivo: movimiento.motivo || undefined,
      proveedor: movimiento.proveedor || undefined,
      confirmar_sobrestock: movimiento.confirmarSobrestock || undefined,
      confirmar_proveedor: movimiento.confirmarProveedor || undefined,
    }),
  });

  return manejarRespuesta(respuesta);
}

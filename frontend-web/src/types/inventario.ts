//src/types/inventario.ts
//productos, categorias, existencias, movimientos_inventario

export type EstadoProducto = 'por_exhibir' | 'a_la_venta' | 'descontinuado';

export interface Categoria {
  id: string;
  nombre: string;
  orden: number;
  activa: boolean;
}

export interface Producto {
  id: string;
  categoriaId: string;
  categoriaNombre?: string;
  sku: string;
  codigoBarras?: string;
  nombre: string;
  tono?: string;
  marca?: string;
  presentacion?: string;
  precioNormal: number;
  precioPromocional?: number;
  stockMinimo: number;
  stockActual: number;
  fotoUrl?: string;
  estado: EstadoProducto;
  descontinuadoEn?: string;
  creadoEn: string;
  actualizadoEn: string;
}

export interface ProductoFormInput {
  categoriaId: string;
  sku: string;
  codigoBarras?: string;
  nombre: string;
  tono?: string;
  presentacion?: string;
  precioNormal: number;
  precioPromocional?: number;
  stockMinimo: number;
  fotoUrl?: string;
  estado: EstadoProducto;
}

export type TipoMovimiento = 'entrada' | 'ajuste' | 'merma';

export interface MovimientoInventarioInput {
  productoId: string;
  sucursalId: string;
  usuarioId: string;
  tipo: TipoMovimiento;
  cantidad: number;
  motivo?: string;
}

export interface Existencia {
  productoId: string;
  sucursalId: string;
  cantidad: number;
  actualizadoEn: string;
}

export interface CategoriaResumen {
  id: string;
  nombre: string;
  porcentaje: number;
}

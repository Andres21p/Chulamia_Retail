//src/types/inventario.ts
//productos, categorias, existencias, movimientos_inventario

export type EstadoProducto = 'por_exhibir' | 'a_la_venta' | 'descontinuado';

export interface Categoria {
  id: string;
  nombre: string;
  orden: number;
  activa: boolean;
}

export interface CategoriaFormInput {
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
  precioCosto?: number; // no llega para los cajeros
  precioNormal: number; // precio de venta
  precioPromocional?: number; // sin uso por ahora (no hay promociones)
  stockMinimo: number;
  stockMaximo?: number; // sin valor = sin límite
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
  precioCosto: number;
  precioNormal: number; // precio de venta
  stockMinimo: number;
  stockMaximo?: number; // vacío = sin límite
  fotoUrl?: string;
  estado: EstadoProducto;
}

export type TipoMovimiento = 'entrada' | 'ajuste' | 'merma';

export interface MovimientoInventarioInput {
  productoId: string;
  sucursalId: string; // el usuario lo toma el backend de la sesión
  tipo: TipoMovimiento;
  cantidad: number;
  motivo?: string;
  proveedor?: string; // obligatorio en entradas
  // Advertencias que el usuario ya confirmó en el SweetAlert
  confirmarSobrestock?: boolean;
  confirmarProveedor?: boolean;
}

export interface Existencia {
  productoId: string;
  sucursalId: string;
  cantidad: number;
  actualizadoEn: string;
}

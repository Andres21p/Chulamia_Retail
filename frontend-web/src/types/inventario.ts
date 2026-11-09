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
  sku: string;
  codigoBarras?: string;
  nombre: string;
  tono?: string;
  marca: string,
  presentacion?: string;
  precioNormal: number;
  precioPromocional?: number;
  stockMinimo: number;
  fotoUrl?: string;
  estado: EstadoProducto;
  descontinuadoEn?: string;
  creadoEn: string;
  actualizadoEn: string;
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


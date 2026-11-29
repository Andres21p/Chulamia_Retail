export const estadosProductoPermitidos = [
  "por_exhibir",
  "a_la_venta",
  "descontinuado",
] as const;

export type EstadoProducto = (typeof estadosProductoPermitidos)[number];

export interface Categoria {
  id: string;
  nombre: string;
  orden: number;
  activa: boolean;
}

export interface NuevaCategoria {
  nombre: string;
  orden?: number;
  activa?: boolean;
}

export interface Producto {
  id: string;
  categoria_id: string;
  categoria_nombre?: string;
  sku: string;
  codigo_barras: string | null;
  nombre: string;
  tono: string | null;
  presentacion: string | null;
  precio_costo: number;
  precio_normal: number; // precio de venta
  precio_promocional: number | null; // sin uso por ahora (no hay promociones)
  stock_minimo: number;
  stock_maximo: number | null; // null = sin límite
  foto_url: string | null;
  estado: EstadoProducto;
  descontinuado_en: Date | null;
  creado_en: Date;
  actualizado_en: Date;
}

export interface NuevoProducto {
  categoria_id: string;
  sku: string;
  codigo_barras?: string | null;
  nombre: string;
  tono?: string | null;
  presentacion?: string | null;
  precio_costo: number;
  precio_normal: number; // precio de venta
  precio_promocional?: number | null;
  stock_minimo?: number;
  stock_maximo?: number | null;
  foto_url?: string | null;
  estado?: EstadoProducto;
}

export type ActualizarProducto = NuevoProducto;

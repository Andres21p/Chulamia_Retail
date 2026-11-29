export const tiposMovimientoPermitidos = [
  "entrada",
  "venta",
  "ajuste",
  "merma",
] as const;

export type TipoMovimiento = (typeof tiposMovimientoPermitidos)[number];

export interface ExistenciaSucursal {
  producto_id: string;
  sucursal_id: string;
  sku: string;
  producto_nombre: string;
  tono: string | null;
  precio_normal: number;
  stock_minimo: number;
  stock_maximo: number | null;
  cantidad: number;
  actualizado_en: Date;
}

export interface NuevoMovimientoInventario {
  producto_id: string;
  sucursal_id: string;
  tipo: Exclude<TipoMovimiento, "venta">;
  cantidad: number; 
  usuario_id: string;
  motivo?: string;
  // Solo en entradas: se guarda al inicio del motivo como "Proveedor: X"
  proveedor?: string;
  // Advertencias que el usuario ya vio y aceptó en el frontend
  confirmar_sobrestock?: boolean;
  confirmar_proveedor?: boolean;
}
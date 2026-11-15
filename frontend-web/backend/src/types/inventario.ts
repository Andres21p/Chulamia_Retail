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
}
export interface ItemVentaInput {
  producto_id: string;
  promocion_id?: string | null;
  cantidad: number;
  precio_unitario: number;
  descuento?: number;
}

export interface PagoVentaInput {
  metodo: "efectivo" | "tarjeta" | "transferencia_qr";
  monto: number;
  referencia?: string | null;
  recibido?: number | null;
  cambio?: number | null;
}

export interface NuevaVentaCompleta {
  folio: string;
  sucursal_id: string;
  turno_id: string;
  cajero_id: string;
  subtotal: number;
  descuento_promos?: number;
  iva: number;
  total: number;
  items: ItemVentaInput[];
  pagos: PagoVentaInput[];
}
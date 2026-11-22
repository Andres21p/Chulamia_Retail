export const metodosPagoPermitidos = ["efectivo", "tarjeta", "transferencia_qr"] as const;
export type MetodoPago = (typeof metodosPagoPermitidos)[number];

// ---------- Lo que manda el punto de venta ----------
// Solo qué productos y cuántos, y cómo se pagó. Los precios, el total,
// el folio, el turno y el cajero los decide el servidor.

export interface ItemVentaInput {
  producto_id: string;
  cantidad: number;
}

export interface PagoVentaInput {
  metodo: MetodoPago;
  monto: number; // lo que se aplica a la venta
  recibido?: number | null; // solo efectivo: lo que entregó el cliente
  referencia?: string | null; // tarjeta / transferencia (opcional)
}

export interface NuevaVentaInput {
  items: ItemVentaInput[];
  pagos: PagoVentaInput[];
}

// ---------- Historial ----------

export interface VentaResumen {
  id: string;
  folio: string;
  estado: string;
  total: number;
  articulos: number;
  creada_en: string;
  cajero_nombre: string;
  turno_nombre: string;
  metodos: MetodoPago[];
}

// ---------- Ticket (lo que devuelve el servidor) ----------

export interface TicketItem {
  producto_id: string;
  sku: string;
  nombre: string;
  tono: string | null;
  cantidad: number;
  precio_unitario: number;
  total_linea: number;
}

export interface TicketPago {
  metodo: MetodoPago;
  monto: number;
  recibido: number | null;
  cambio: number | null;
  referencia: string | null;
}

export interface Ticket {
  id: string;
  folio: string;
  estado: string;
  sucursal_id: string;
  sucursal_nombre: string;
  turno_id: string;
  turno_nombre: string;
  cajero_id: string;
  cajero_nombre: string;
  total: number; // sin IVA: es la suma de los precios de venta
  articulos: number; // piezas vendidas
  completada_en: string | null;
  items: TicketItem[];
  pagos: TicketPago[];
}

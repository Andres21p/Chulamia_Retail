// src/types/venta.ts
// ventas, venta_items, pagos, turnos, cierres_caja
// Sin clientes: todas las ventas son a público general.

import type { Producto } from './inventario';

export type EstadoTurno = 'abierto' | 'cerrado';
export type EstadoVenta = 'abierta' | 'suspendida' | 'completada' | 'cancelada';
export type MetodoPago = 'efectivo' | 'tarjeta' | 'transferencia_qr';

export interface Turno {
  id: string;
  sucursalId: string;
  sucursalNombre?: string;
  usuarioId: string;
  usuarioNombre?: string; // quien abrió la caja
  nombre: string;
  fondoInicial: number;
  estado: EstadoTurno;
  abiertoEn: string; // "AAAA-MM-DD HH:MM:SS" (hora del servidor)
  cerradoEn?: string;
}

/** Lo vendido en un turno; los totales los calcula el servidor */
export interface ResumenTurno {
  turno: Turno;
  ventasCount: number;
  totalVentas: number;
  totalEfectivo: number;
  totalTarjeta: number;
  totalTransferencia: number;
  efectivoEsperado: number; // fondo inicial + efectivo cobrado
}

/** Entidad para el resumen y balance del cierre de caja */
export interface CierreCaja {
  id: string;
  turnoId: string;
  usuarioId: string;
  usuarioNombre?: string;
  totalEfectivo: number;
  totalTarjeta: number;
  totalTransferencia: number;
  totalTurno: number;
  efectivoEsperado: number;
  efectivoContado: number;
  diferencia: number;
  notas?: string;
  cerradoEn: string;
}

export interface VentaItem {
  id?: string;
  productoId: string;
  producto?: Producto;
  promocionId?: string;
  cantidad: number;
  precioUnitario: number;
  descuento: number;
  totalLinea: number;
}

export interface Venta {
  id?: string;
  folio: string;
  sucursalId: string;
  turnoId: string;
  cajeroId: string;
  estado: EstadoVenta;
  subtotal: number;
  descuentoPromos: number;
  iva: number;
  total: number;
  items: VentaItem[];
  creadaEn?: string;
}

export interface Pago {
  id?: string;
  ventaId: string;
  metodo: MetodoPago;
  monto: number;
  referencia?: string;
  recibido?: number;
  cambio?: number;
}

/**
 * Lo que manda el punto de venta: solo qué productos y cuántos, y cómo se pagó.
 * Precios, total, folio, turno y cajero los pone el servidor. No hay IVA.
 */
export interface RegistrarVentaPayload {
  items: { productoId: string; cantidad: number }[];
  pagos: {
    metodo: MetodoPago;
    monto: number; // lo que se aplica a la venta
    recibido?: number; // solo efectivo
    referencia?: string; // tarjeta / transferencia
  }[];
}

export interface TicketItem {
  productoId: string;
  sku: string;
  nombre: string;
  tono?: string;
  cantidad: number;
  precioUnitario: number;
  totalLinea: number;
}

export interface TicketPago {
  metodo: MetodoPago;
  monto: number;
  recibido?: number;
  cambio?: number;
  referencia?: string;
}

/** Ticket de una venta registrada (cifras confirmadas por el servidor) */
export interface TicketVenta {
  id: string;
  folio: string;
  estado: EstadoVenta;
  sucursalNombre: string;
  turnoNombre: string;
  cajeroNombre: string;
  total: number;
  articulos: number;
  completadaEn?: string; // "AAAA-MM-DD HH:MM:SS"
  items: TicketItem[];
  pagos: TicketPago[];
}

/** Renglón del historial de ventas */
export interface VentaResumen {
  id: string;
  folio: string;
  estado: EstadoVenta;
  total: number;
  articulos: number;
  creadaEn: string; // "AAAA-MM-DD HH:MM:SS"
  cajeroNombre: string;
  turnoNombre: string;
  metodos: MetodoPago[];
}

/** Cierre de caja con los datos de su turno (historial) */
export interface CierreConTurno extends CierreCaja {
  turnoNombre: string;
  abiertoEn: string;
  abiertoPor: string;
  fondoInicial: number;
}

export const NOMBRE_METODO_PAGO: Record<MetodoPago, string> = {
  efectivo: 'Efectivo',
  tarjeta: 'Tarjeta',
  transferencia_qr: 'Transferencia / QR',
};

export interface DashboardStats {
  ventasDelDia: number;
  ticketsCount: number;
  piezas: number;
  ticketPromedio: number;
  stockCriticoCount: number;
}

/** Participación de una categoría en lo vendido del día */
export interface CategoriaVentas {
  id: string;
  nombre: string;
  unidades: number;
  total: number;
  porcentaje: number; // sobre el dinero vendido
}

export interface Dashboard {
  stats: DashboardStats;
  categorias: CategoriaVentas[];
  productosTop: ProductoTopVentas[];
}

export interface ProductoTopVentas {
  id: string;
  iniciales: string;
  nombre: string;
  sku: string;
  unidadesVendidas: number;
  totalMonto: number;
}

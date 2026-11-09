// src/types/venta.ts
// ventas, venta_items, pagos, turnos, cierres_caja, clientes

import type { Producto } from './inventario';

export type EstadoTurno = 'abierto' | 'cerrado';
export type EstadoVenta = 'abierta' | 'suspendida' | 'completada' | 'cancelada';
export type MetodoPago = 'efectivo' | 'tarjeta' | 'transferencia_qr';

export interface Turno {
  id: string;
  sucursalId: string;
  usuarioId: string;
  nombre: string;
  fondoInicial: number;
  estado: EstadoTurno;
  abiertoEn: string;
  cerradoEn?: string;
}

/** Entidad para el resumen y balance del cierre de caja */
export interface CierreCaja {
  id: string;
  turnoId: string;
  usuarioId: string;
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

export interface Cliente {
  id: string;
  nombre: string;
  telefono?: string;
  email?: string;
  puntosLealtad: number;
  creadoEn?: string;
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
  clienteId?: string;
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

export interface RegistrarVentaPayload {
  sucursalId: string;
  turnoId: string;
  clienteId?: string;
  items: {
    productoId: string;
    cantidad: number;
    precioUnitario: number;
    descuento: number;
  }[];
  pagos: Omit<Pago, "id" | "ventaId">[];
  subtotal: number;
  descuentoPromos: number;
  iva: number;
  total: number;
}

export interface DashboardStats {
  ventasDelDia: number;
  ticketsCount: number;
  stockCriticoCount: number;
}

export interface ProductoTopVentas {
  id: string;
  iniciales: string;
  nombre: string;
  sku: string;
  unidadesVendidas: number;
  totalMonto: number;
}

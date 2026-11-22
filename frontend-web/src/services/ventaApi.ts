// src/services/ventaApi.ts

import type {
  RegistrarVentaPayload,
  VentaResumen,
  Dashboard,
  DashboardStats,
  ProductoTopVentas,
  TicketVenta,
  MetodoPago,
  EstadoVenta,
} from "../types/venta";
import { API_BASE, apiFetch } from "./http";

// ---------- Cobro (punto de venta) ----------

interface TicketApiRow {
  id: string;
  folio: string;
  estado: EstadoVenta;
  sucursal_nombre: string;
  turno_nombre: string;
  cajero_nombre: string;
  total: number;
  articulos: number;
  completada_en: string | null;
  items: {
    producto_id: string;
    sku: string;
    nombre: string;
    tono: string | null;
    cantidad: number;
    precio_unitario: number;
    total_linea: number;
  }[];
  pagos: {
    metodo: MetodoPago;
    monto: number;
    recibido: number | null;
    cambio: number | null;
    referencia: string | null;
  }[];
}

function mapearTicket(row: TicketApiRow): TicketVenta {
  return {
    id: row.id,
    folio: row.folio,
    estado: row.estado,
    sucursalNombre: row.sucursal_nombre,
    turnoNombre: row.turno_nombre,
    cajeroNombre: row.cajero_nombre,
    total: Number(row.total),
    articulos: Number(row.articulos),
    completadaEn: row.completada_en ?? undefined,
    items: row.items.map((i) => ({
      productoId: i.producto_id,
      sku: i.sku,
      nombre: i.nombre,
      tono: i.tono ?? undefined,
      cantidad: Number(i.cantidad),
      precioUnitario: Number(i.precio_unitario),
      totalLinea: Number(i.total_linea),
    })),
    pagos: row.pagos.map((p) => ({
      metodo: p.metodo,
      monto: Number(p.monto),
      recibido: p.recibido ?? undefined,
      cambio: p.cambio ?? undefined,
      referencia: p.referencia ?? undefined,
    })),
  };
}

export async function registrarVenta(datos: RegistrarVentaPayload): Promise<TicketVenta> {
  const respuesta = await apiFetch(`${API_BASE}/ventas`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      items: datos.items.map((i) => ({ producto_id: i.productoId, cantidad: i.cantidad })),
      pagos: datos.pagos.map((p) => ({
        metodo: p.metodo,
        monto: p.monto,
        recibido: p.recibido ?? null,
        referencia: p.referencia?.trim() || null,
      })),
    }),
  });

  const resultado = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) {
    throw new Error(resultado.mensaje || "No se pudo registrar la venta.");
  }
  return mapearTicket(resultado.ticket);
}

export async function obtenerTicket(ventaId: string): Promise<TicketVenta> {
  const respuesta = await apiFetch(`${API_BASE}/ventas/${ventaId}`);
  const resultado = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) throw new Error(resultado.mensaje || "No se encontró la venta.");
  return mapearTicket(resultado);
}

// ---------- Historial ----------

interface VentaResumenApiRow {
  id: string;
  folio: string;
  estado: EstadoVenta;
  total: number;
  articulos: number;
  creada_en: string;
  cajero_nombre: string;
  turno_nombre: string;
  metodos: MetodoPago[];
}

/** Ventas de un día (AAAA-MM-DD). Sin sucursal: la del usuario. */
export async function obtenerVentas(fecha: string, sucursalId?: string): Promise<VentaResumen[]> {
  const params = new URLSearchParams({ fecha });
  if (sucursalId) params.set("sucursalId", sucursalId);
  const respuesta = await apiFetch(`${API_BASE}/ventas?${params}`);
  const datos = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) throw new Error(datos.mensaje || "No se pudo obtener el historial de ventas.");
  return (datos as VentaResumenApiRow[]).map((v) => ({
    id: v.id,
    folio: v.folio,
    estado: v.estado,
    total: Number(v.total),
    articulos: Number(v.articulos),
    creadaEn: v.creada_en,
    cajeroNombre: v.cajero_nombre,
    turnoNombre: v.turno_nombre,
    metodos: v.metodos,
  }));
}

// Los turnos (abrir/cerrar caja) están en services/turnoApi.ts

// ---------- Dashboard operativo ----------

interface DashboardApi {
  ventas_del_dia: number;
  tickets: number;
  piezas: number;
  ticket_promedio: number;
  stock_critico: number;
  top_productos: { id: string; nombre: string; sku: string; unidades: number; total: number }[];
  categorias: { id: string; nombre: string; unidades: number; total: number; porcentaje: number }[];
}

function iniciales(nombre: string): string {
  const palabras = nombre.split(" ").filter(Boolean);
  return (palabras.length >= 2 ? palabras[0][0] + palabras[1][0] : nombre.slice(0, 2)).toUpperCase();
}

/** Métricas de un día (AAAA-MM-DD). Sin sucursal: la del usuario. */
export async function obtenerDashboard(fecha: string, sucursalId?: string): Promise<Dashboard> {
  const params = new URLSearchParams({ fecha });
  if (sucursalId) params.set("sucursalId", sucursalId);
  const respuesta = await apiFetch(`${API_BASE}/dashboard?${params}`);
  const d = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) throw new Error(d.mensaje || "No se pudieron consultar las métricas del día.");
  const datos = d as DashboardApi;

  const stats: DashboardStats = {
    ventasDelDia: Number(datos.ventas_del_dia),
    ticketsCount: Number(datos.tickets),
    piezas: Number(datos.piezas),
    ticketPromedio: Number(datos.ticket_promedio),
    stockCriticoCount: Number(datos.stock_critico),
  };
  const productosTop: ProductoTopVentas[] = datos.top_productos.map((p) => ({
    id: p.id,
    iniciales: iniciales(p.nombre),
    nombre: p.nombre,
    sku: p.sku,
    unidadesVendidas: Number(p.unidades),
    totalMonto: Number(p.total),
  }));
  return { stats, productosTop, categorias: datos.categorias };
}

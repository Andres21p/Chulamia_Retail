// src/services/ventaApi.ts

import type {
  Venta,
  Turno,
  CierreCaja,
  Cliente,
  RegistrarVentaPayload,
  DashboardStats,
  ProductoTopVentas,
} from "../types/venta";

const API_VENTA_URL = "http://localhost:3000/api/venta";

export async function registrarVenta(datos: RegistrarVentaPayload): Promise<Venta> {
  const respuesta = await fetch(`${API_VENTA_URL}/ventas`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(datos),
  });

  const resultado = await respuesta.json();
  if (!respuesta.ok) {
    throw new Error(resultado.mensaje || "No se pudo procesar la venta.");
  }
  return resultado;
}

export async function obtenerHistorialVentas(): Promise<Venta[]> {
  const respuesta = await fetch(`${API_VENTA_URL}/ventas`);
  if (!respuesta.ok) {
    throw new Error("No se pudo obtener el historial de ventas.");
  }
  return respuesta.json();
}

export async function obtenerVentaPorFolio(folio: string): Promise<Venta> {
  const respuesta = await fetch(`${API_VENTA_URL}/ventas/${folio}`);
  if (!respuesta.ok) {
    throw new Error("No se encontró el ticket o venta consultada.");
  }
  return respuesta.json();
}

export async function obtenerTurnoActivo(sucursalId: string): Promise<Turno | null> {
  const respuesta = await fetch(`${API_VENTA_URL}/turnos/activo?sucursalId=${sucursalId}`);
  if (!respuesta.ok) {
    throw new Error("No se pudo obtener la información del turno actual.");
  }
  return respuesta.json();
}

export async function abrirTurno(
  sucursalId: string,
  fondoInicial: number
): Promise<Turno> {
  const respuesta = await fetch(`${API_VENTA_URL}/turnos/abrir`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sucursalId, fondoInicial }),
  });

  const resultado = await respuesta.json();
  if (!respuesta.ok) {
    throw new Error(resultado.mensaje || "No fue posible abrir la caja.");
  }
  return resultado;
}

export async function cerrarTurno(
  turnoId: string,
  datosCierre: Omit<CierreCaja, "id" | "turnoId" | "cerradoEn">
): Promise<CierreCaja> {
  const respuesta = await fetch(`${API_VENTA_URL}/turnos/${turnoId}/cerrar`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(datosCierre),
  });

  const resultado = await respuesta.json();
  if (!respuesta.ok) {
    throw new Error(resultado.mensaje || "Error al realizar el cierre de caja.");
  }
  return resultado;
}

// ==========================================
// MÉTRICAS PARA DASHBOARD OPERATIVO
// ==========================================

export async function obtenerStatsDashboard(): Promise<DashboardStats> {
  const respuesta = await fetch(`${API_VENTA_URL}/dashboard/stats`);
  if (!respuesta.ok) {
    throw new Error("No se pudieron consultar las métricas generales del día.");
  }
  return respuesta.json();
}

export async function obtenerProductosTopVentas(): Promise<ProductoTopVentas[]> {
  const respuesta = await fetch(`${API_VENTA_URL}/dashboard/top-productos`);
  if (!respuesta.ok) {
    throw new Error("No se pudo obtener el ranking de productos más vendidos.");
  }
  return respuesta.json();
}

export async function obtenerClientes(busqueda?: string): Promise<Cliente[]> {
  const url = busqueda 
    ? `${API_VENTA_URL}/clientes?q=${encodeURIComponent(busqueda)}`
    : `${API_VENTA_URL}/clientes`;

  const respuesta = await fetch(url);
  if (!respuesta.ok) {
    throw new Error("No fue posible cargar el directorio de clientes.");
  }
  return respuesta.json();
}
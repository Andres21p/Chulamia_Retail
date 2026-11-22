// Turnos de caja: abrir, consultar y cerrar (arqueo)
import type { CierreCaja, CierreConTurno, EstadoTurno, ResumenTurno, Turno } from "../types/venta";
import { API_BASE, apiFetch } from "./http";

const API_URL = `${API_BASE}/turnos`;

interface TurnoApiRow {
  id: string;
  sucursal_id: string;
  sucursal_nombre: string;
  usuario_id: string;
  usuario_nombre: string;
  nombre: string;
  fondo_inicial: number;
  estado: EstadoTurno;
  abierto_en: string;
  cerrado_en: string | null;
}

interface ResumenApiRow {
  turno: TurnoApiRow;
  ventas_count: number;
  total_ventas: number;
  total_efectivo: number;
  total_tarjeta: number;
  total_transferencia: number;
  efectivo_esperado: number;
}

interface CierreApiRow {
  id: string;
  turno_id: string;
  usuario_id: string;
  usuario_nombre: string;
  total_efectivo: number;
  total_tarjeta: number;
  total_transferencia: number;
  total_turno: number;
  efectivo_esperado: number;
  efectivo_contado: number;
  diferencia: number;
  notas: string | null;
  cerrado_en: string;
}

function mapearTurno(row: TurnoApiRow): Turno {
  return {
    id: row.id,
    sucursalId: row.sucursal_id,
    sucursalNombre: row.sucursal_nombre,
    usuarioId: row.usuario_id,
    usuarioNombre: row.usuario_nombre,
    nombre: row.nombre,
    fondoInicial: Number(row.fondo_inicial),
    estado: row.estado,
    abiertoEn: row.abierto_en,
    cerradoEn: row.cerrado_en ?? undefined,
  };
}

function mapearResumen(row: ResumenApiRow): ResumenTurno {
  return {
    turno: mapearTurno(row.turno),
    ventasCount: Number(row.ventas_count),
    totalVentas: Number(row.total_ventas),
    totalEfectivo: Number(row.total_efectivo),
    totalTarjeta: Number(row.total_tarjeta),
    totalTransferencia: Number(row.total_transferencia),
    efectivoEsperado: Number(row.efectivo_esperado),
  };
}

function mapearCierre(row: CierreApiRow): CierreCaja {
  return {
    id: row.id,
    turnoId: row.turno_id,
    usuarioId: row.usuario_id,
    usuarioNombre: row.usuario_nombre,
    totalEfectivo: Number(row.total_efectivo),
    totalTarjeta: Number(row.total_tarjeta),
    totalTransferencia: Number(row.total_transferencia),
    totalTurno: Number(row.total_turno),
    efectivoEsperado: Number(row.efectivo_esperado),
    efectivoContado: Number(row.efectivo_contado),
    diferencia: Number(row.diferencia),
    notas: row.notas ?? undefined,
    cerradoEn: row.cerrado_en,
  };
}

async function leer<T>(respuesta: Response, mensajeError: string): Promise<T> {
  const datos = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) throw new Error(datos.mensaje || mensajeError);
  return datos as T;
}

const JSON_HEADERS = { "Content-Type": "application/json" };

// Turno abierto de la sucursal (o null si la caja está cerrada)
export async function obtenerTurnoActivo(sucursalId: string): Promise<ResumenTurno | null> {
  const respuesta = await apiFetch(`${API_URL}/activo?sucursalId=${encodeURIComponent(sucursalId)}`);
  const datos = await leer<ResumenApiRow | null>(respuesta, "No se pudo consultar el estado de la caja.");
  return datos ? mapearResumen(datos) : null;
}

export async function abrirTurno(datos: {
  sucursalId: string;
  nombre: string;
  fondoInicial: number;
}): Promise<ResumenTurno> {
  const respuesta = await apiFetch(`${API_URL}/abrir`, {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify({
      sucursal_id: datos.sucursalId,
      nombre: datos.nombre.trim(),
      fondo_inicial: datos.fondoInicial,
    }),
  });
  return mapearResumen(await leer<ResumenApiRow>(respuesta, "No fue posible abrir la caja."));
}

// Totales actualizados para el arqueo
export async function obtenerResumenTurno(turnoId: string): Promise<ResumenTurno> {
  const respuesta = await apiFetch(`${API_URL}/${turnoId}/resumen`);
  return mapearResumen(await leer<ResumenApiRow>(respuesta, "No se pudo calcular el resumen del turno."));
}

/** Cierres de caja de un día (AAAA-MM-DD). Sin sucursal: la del usuario. */
export async function obtenerCierres(fecha: string, sucursalId?: string): Promise<CierreConTurno[]> {
  const params = new URLSearchParams({ fecha });
  if (sucursalId) params.set("sucursalId", sucursalId);
  const respuesta = await apiFetch(`${API_URL}/cierres?${params}`);
  const filas = await leer<(CierreApiRow & { turno_nombre: string; abierto_en: string; abierto_por: string; fondo_inicial: number })[]>(
    respuesta,
    "No se pudieron consultar los cierres de caja."
  );
  return filas.map((f) => ({
    ...mapearCierre(f),
    turnoNombre: f.turno_nombre,
    abiertoEn: f.abierto_en,
    abiertoPor: f.abierto_por,
    fondoInicial: Number(f.fondo_inicial),
  }));
}

export async function cerrarTurno(
  turnoId: string,
  datos: { efectivoContado: number; notas?: string }
): Promise<{ cierre: CierreCaja; resumen: ResumenTurno }> {
  const respuesta = await apiFetch(`${API_URL}/${turnoId}/cerrar`, {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify({
      efectivo_contado: datos.efectivoContado,
      notas: datos.notas?.trim() || null,
    }),
  });
  const r = await leer<{ cierre: CierreApiRow; resumen: ResumenApiRow }>(
    respuesta,
    "Error al realizar el cierre de caja."
  );
  return { cierre: mapearCierre(r.cierre), resumen: mapearResumen(r.resumen) };
}

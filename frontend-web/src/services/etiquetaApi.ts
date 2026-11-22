import type {
  Impresora,
  ImpresoraFormInput,
  PlantillaEtiqueta,
  TipoConexionImpresora,
  TrabajoEtiquetas,
  CrearPlantillaEtiquetaDTO,
  SolicitarImpresionLoteDTO
} from "../types/etiqueta";

import { API_BASE, apiFetch } from "./http";

const API_URL = `${API_BASE}/etiquetas`;

// ---------- Impresoras ----------

interface ImpresoraApiRow {
  id: string;
  sucursal_id: string;
  sucursal_nombre?: string;
  nombre: string;
  conexion: TipoConexionImpresora;
  dpi: number;
  activa: boolean;
}

function mapearImpresora(row: ImpresoraApiRow): Impresora {
  return {
    id: row.id,
    sucursalId: row.sucursal_id,
    sucursalNombre: row.sucursal_nombre,
    nombre: row.nombre,
    conexion: row.conexion,
    dpi: Number(row.dpi),
    activa: Boolean(row.activa),
  };
}

function impresoraABody(datos: ImpresoraFormInput) {
  return JSON.stringify({
    sucursal_id: datos.sucursalId,
    nombre: datos.nombre.trim(),
    conexion: datos.conexion,
    dpi: datos.dpi,
    activa: datos.activa,
  });
}

async function leerRespuesta<T>(respuesta: Response, mensajeError: string): Promise<T> {
  const datos = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) {
    throw new Error(datos.mensaje || mensajeError);
  }
  return datos as T;
}

export async function obtenerImpresoras(sucursalId?: string): Promise<Impresora[]> {
  const filtro = sucursalId ? `?sucursalId=${encodeURIComponent(sucursalId)}` : "";
  const respuesta = await apiFetch(`${API_URL}/impresoras${filtro}`);
  const filas = await leerRespuesta<ImpresoraApiRow[]>(
    respuesta,
    "No fue posible cargar las impresoras configuradas."
  );
  return filas.map(mapearImpresora);
}

export async function crearImpresora(datos: ImpresoraFormInput): Promise<Impresora> {
  const respuesta = await apiFetch(`${API_URL}/impresoras`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: impresoraABody(datos),
  });
  const resultado = await leerRespuesta<{ impresora: ImpresoraApiRow }>(
    respuesta,
    "Error al registrar la impresora."
  );
  return mapearImpresora(resultado.impresora);
}

export async function actualizarImpresora(
  id: string,
  datos: ImpresoraFormInput
): Promise<Impresora> {
  const respuesta = await apiFetch(`${API_URL}/impresoras/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: impresoraABody(datos),
  });
  const resultado = await leerRespuesta<{ impresora: ImpresoraApiRow }>(
    respuesta,
    "Error al actualizar la impresora."
  );
  return mapearImpresora(resultado.impresora);
}

// ---------- Sucursales (solo lectura) ----------

export interface SucursalResumen {
  id: string;
  nombre: string;
}

export async function obtenerSucursales(): Promise<SucursalResumen[]> {
  const respuesta = await apiFetch(`${API_BASE}/sucursales`);
  return leerRespuesta<SucursalResumen[]>(respuesta, "No se pudieron cargar las sucursales.");
}

// ---------- Plantillas ----------

interface PlantillaApiRow {
  id: string;
  nombre: string;
  tipo_rollo: string;
  ancho_mm: number;
  alto_mm: number;
  margen_mm: number;
  simbologia: PlantillaEtiqueta["simbologia"];
  orientacion: PlantillaEtiqueta["orientacion"];
  perfil_termico: string | null;
  elementos: PlantillaEtiqueta["elementos"];
  creada_por: string | null;
  creada_por_nombre?: string | null;
  creado_en: string;
}

function mapearPlantilla(row: PlantillaApiRow): PlantillaEtiqueta {
  return {
    id: row.id,
    nombre: row.nombre,
    tipoRollo: row.tipo_rollo,
    anchoMm: Number(row.ancho_mm),
    altoMm: Number(row.alto_mm),
    margenMm: Number(row.margen_mm),
    simbologia: row.simbologia,
    orientacion: row.orientacion,
    perfilTermico: row.perfil_termico ?? undefined,
    elementos: Array.isArray(row.elementos) ? row.elementos : [],
    creadaPor: row.creada_por ?? undefined,
    creadaPorNombre: row.creada_por_nombre ?? undefined,
    creadoEn: row.creado_en,
  };
}

function plantillaABody(datos: CrearPlantillaEtiquetaDTO) {
  return JSON.stringify({
    nombre: datos.nombre.trim(),
    tipo_rollo: datos.tipoRollo.trim(),
    ancho_mm: datos.anchoMm,
    alto_mm: datos.altoMm,
    margen_mm: datos.margenMm,
    simbologia: datos.simbologia,
    orientacion: datos.orientacion,
    perfil_termico: datos.perfilTermico?.trim() || null,
    elementos: datos.elementos,
    creada_por: datos.creadaPor ?? null,
  });
}

export async function obtenerPlantillas(): Promise<PlantillaEtiqueta[]> {
  const respuesta = await apiFetch(`${API_URL}/plantillas`);
  const filas = await leerRespuesta<PlantillaApiRow[]>(
    respuesta,
    "No se pudieron consultar las plantillas de etiqueta."
  );
  return filas.map(mapearPlantilla);
}

export async function crearPlantilla(
  datos: CrearPlantillaEtiquetaDTO
): Promise<PlantillaEtiqueta> {
  const respuesta = await apiFetch(`${API_URL}/plantillas`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: plantillaABody(datos),
  });
  const resultado = await leerRespuesta<{ plantilla: PlantillaApiRow }>(
    respuesta,
    "Error al guardar la plantilla de etiqueta."
  );
  return mapearPlantilla(resultado.plantilla);
}

export async function actualizarPlantilla(
  id: string,
  datos: CrearPlantillaEtiquetaDTO
): Promise<PlantillaEtiqueta> {
  const respuesta = await apiFetch(`${API_URL}/plantillas/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: plantillaABody(datos),
  });
  const resultado = await leerRespuesta<{ plantilla: PlantillaApiRow }>(
    respuesta,
    "Error al actualizar la plantilla de etiqueta."
  );
  return mapearPlantilla(resultado.plantilla);
}

export async function solicitarImpresionLote(
  lote: SolicitarImpresionLoteDTO
): Promise<TrabajoEtiquetas> {
  const respuesta = await apiFetch(`${API_URL}/imprimir`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(lote),
  });

  const resultado = await respuesta.json();
  if (!respuesta.ok) {
    throw new Error(resultado.mensaje || "Error al enviar el trabajo a la impresora.");
  }
  return resultado;
}
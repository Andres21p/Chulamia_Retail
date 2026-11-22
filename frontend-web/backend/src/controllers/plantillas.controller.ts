import type { Request, Response } from "express";
import {
  actualizarPlantilla,
  crearPlantilla,
  listarPlantillas,
} from "../repositories/plantillas.repository.ts";
import {
  alineacionesPermitidas,
  orientacionesPermitidas,
  rotacionesPermitidas,
  simbologiasPermitidas,
  tiposElementoPermitidos,
  type Alineacion,
  type ElementoEtiqueta,
  type NuevaPlantilla,
  type Orientacion,
  type Rotacion,
  type Simbologia,
  type TipoElemento,
} from "../types/etiquetas.ts";
import { AppError } from "../middlewares/error.middleware.ts";
import { usuarioDe } from "../middlewares/auth.middleware.ts";
import { esUuidValido, obtenerUuid } from "../utils/validadores.ts";

// Límites razonables para etiquetas térmicas de retail
const MEDIDA_MIN_MM = 10;
const MEDIDA_MAX_MM = 200;
const MARGEN_MAX_MM = 20;
const FUENTE_MIN = 4;
const FUENTE_MAX = 72;
const MAX_ELEMENTOS = 30;

type Cuerpo = Record<string, unknown>;

function texto(valor: unknown, campo: string, max: number, obligatorio = true): string | null {
  if (valor === undefined || valor === null || (typeof valor === "string" && valor.trim() === "")) {
    if (obligatorio) throw new AppError(400, `El campo '${campo}' es obligatorio.`);
    return null;
  }
  if (typeof valor !== "string") throw new AppError(400, `El campo '${campo}' debe ser texto.`);
  const limpio = valor.trim();
  if (limpio.length > max) {
    throw new AppError(400, `El campo '${campo}' no puede tener más de ${max} caracteres.`);
  }
  return limpio;
}

function numero(valor: unknown, campo: string, min: number, max: number): number {
  const n = Number(valor);
  if (valor === null || valor === "" || !Number.isFinite(n) || n < min || n > max) {
    throw new AppError(400, `El campo '${campo}' debe estar entre ${min} y ${max}.`);
  }
  return Math.round(n * 10) / 10; // la BD guarda 1 decimal
}

function opcion<T extends string | number>(
  valor: unknown,
  permitidos: readonly T[],
  campo: string,
): T {
  if (!permitidos.includes(valor as T)) {
    throw new AppError(400, `El valor de '${campo}' no es válido.`);
  }
  return valor as T;
}

function validarElemento(
  bruto: unknown,
  indice: number,
  ancho: number,
  alto: number,
): ElementoEtiqueta {
  if (typeof bruto !== "object" || bruto === null) {
    throw new AppError(400, `El elemento #${indice + 1} no es válido.`);
  }
  const e = bruto as Cuerpo;
  const ref = `elemento #${indice + 1}`;

  const elemento: ElementoEtiqueta = {
    id: texto(e.id, `${ref}.id`, 40) as string,
    tipo: opcion<TipoElemento>(e.tipo, tiposElementoPermitidos, `${ref}.tipo`),
    xMm: numero(e.xMm, `${ref}.x`, 0, ancho),
    yMm: numero(e.yMm, `${ref}.y`, 0, alto),
    anchoMm: numero(e.anchoMm, `${ref}.ancho`, 0.5, MEDIDA_MAX_MM),
    altoMm: numero(e.altoMm, `${ref}.alto`, 0.5, MEDIDA_MAX_MM),
    rotacion: opcion<Rotacion>(Number(e.rotacion ?? 0) as Rotacion, rotacionesPermitidas, `${ref}.rotación`),
  };

  // Campos opcionales: solo se guardan si vienen
  if (e.contenido !== undefined) {
    elemento.contenido = texto(e.contenido, `${ref}.contenido`, 120, false) ?? "";
  }
  if (e.tamanioFuente !== undefined) {
    elemento.tamanioFuente = numero(e.tamanioFuente, `${ref}.tamaño de fuente`, FUENTE_MIN, FUENTE_MAX);
  }
  if (e.alineacion !== undefined) {
    elemento.alineacion = opcion<Alineacion>(e.alineacion, alineacionesPermitidas, `${ref}.alineación`);
  }
  for (const campo of ["negrita", "mayusculas", "mostrarTextoCodigo"] as const) {
    if (e[campo] !== undefined) {
      if (typeof e[campo] !== "boolean") {
        throw new AppError(400, `El campo '${ref}.${campo}' debe ser verdadero o falso.`);
      }
      elemento[campo] = e[campo];
    }
  }

  return elemento;
}

function validarDatosPlantilla(cuerpo: Cuerpo): NuevaPlantilla {
  const ancho = numero(cuerpo.ancho_mm, "ancho_mm", MEDIDA_MIN_MM, MEDIDA_MAX_MM);
  const alto = numero(cuerpo.alto_mm, "alto_mm", MEDIDA_MIN_MM, MEDIDA_MAX_MM);
  const margen = numero(cuerpo.margen_mm ?? 0, "margen_mm", 0, MARGEN_MAX_MM);

  if (!Array.isArray(cuerpo.elementos)) {
    throw new AppError(400, "Los elementos de la plantilla deben enviarse como lista.");
  }
  if (cuerpo.elementos.length > MAX_ELEMENTOS) {
    throw new AppError(400, `Una plantilla puede tener como máximo ${MAX_ELEMENTOS} elementos.`);
  }

  if (cuerpo.creada_por !== undefined && cuerpo.creada_por !== null && !esUuidValido(cuerpo.creada_por)) {
    throw new AppError(400, "El usuario creador no es válido.");
  }

  return {
    nombre: texto(cuerpo.nombre, "nombre", 80) as string,
    tipo_rollo: texto(cuerpo.tipo_rollo, "tipo_rollo", 80) as string,
    ancho_mm: ancho,
    alto_mm: alto,
    margen_mm: margen,
    simbologia: opcion<Simbologia>(cuerpo.simbologia ?? "Code 128", simbologiasPermitidas, "simbologia"),
    orientacion: opcion<Orientacion>(cuerpo.orientacion ?? "apaisada", orientacionesPermitidas, "orientacion"),
    perfil_termico: texto(cuerpo.perfil_termico, "perfil_termico", 40, false),
    elementos: cuerpo.elementos.map((e, i) => validarElemento(e, i, ancho, alto)),
    creada_por: (cuerpo.creada_por as string | undefined) ?? null,
  };
}

export async function obtenerPlantillas(_req: Request, res: Response): Promise<void> {
  res.json(await listarPlantillas());
}

export async function registrarPlantilla(req: Request, res: Response): Promise<void> {
  // El creador es siempre el usuario de la sesión
  const datos = { ...validarDatosPlantilla(req.body as Cuerpo), creada_por: usuarioDe(req).id };
  const plantilla = await crearPlantilla(datos);
  res.status(201).json({ mensaje: "Plantilla registrada correctamente.", plantilla });
}

export async function modificarPlantilla(req: Request, res: Response): Promise<void> {
  const id = obtenerUuid(req);
  const datos = validarDatosPlantilla(req.body as Cuerpo);

  const plantilla = await actualizarPlantilla(id, datos);
  if (!plantilla) throw new AppError(404, "La plantilla no fue encontrada.");

  res.json({ mensaje: "Plantilla actualizada correctamente.", plantilla });
}

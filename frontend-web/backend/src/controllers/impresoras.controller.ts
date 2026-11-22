import type { Request, Response } from "express";
import {
  actualizarImpresora,
  crearImpresora,
  listarImpresoras,
} from "../repositories/impresoras.repository.ts";
import {
  conexionesImpresoraPermitidas,
  type ConexionImpresora,
  type NuevaImpresora,
} from "../types/etiquetas.ts";
import { AppError } from "../middlewares/error.middleware.ts";
import { esUuidValido, obtenerUuid } from "../utils/validadores.ts";

const MAX_NOMBRE = 80; // VARCHAR(80)
const DPI_MIN = 100;
const DPI_MAX = 1200;

function validarDatosImpresora(datos: Partial<NuevaImpresora>): NuevaImpresora {
  if (!esUuidValido(datos.sucursal_id)) {
    throw new AppError(400, "La sucursal seleccionada no es válida.");
  }

  if (typeof datos.nombre !== "string" || datos.nombre.trim() === "") {
    throw new AppError(400, "El nombre de la impresora es obligatorio.");
  }
  const nombre = datos.nombre.trim();
  if (nombre.length > MAX_NOMBRE) {
    throw new AppError(400, `El nombre no puede tener más de ${MAX_NOMBRE} caracteres.`);
  }

  if (!conexionesImpresoraPermitidas.includes(datos.conexion as ConexionImpresora)) {
    throw new AppError(400, "El tipo de conexión debe ser USB, red o bluetooth.");
  }

  const dpi = Number(datos.dpi);
  if (!Number.isInteger(dpi) || dpi < DPI_MIN || dpi > DPI_MAX) {
    throw new AppError(400, `La resolución debe ser un entero entre ${DPI_MIN} y ${DPI_MAX} dpi.`);
  }

  if (datos.activa !== undefined && typeof datos.activa !== "boolean") {
    throw new AppError(400, "El campo 'activa' debe ser verdadero o falso.");
  }

  return {
    sucursal_id: datos.sucursal_id,
    nombre,
    conexion: datos.conexion as ConexionImpresora,
    dpi,
    activa: datos.activa ?? true,
  };
}

export async function obtenerImpresoras(req: Request, res: Response): Promise<void> {
  const { sucursalId } = req.query;
  if (sucursalId !== undefined && !esUuidValido(sucursalId)) {
    throw new AppError(400, "El filtro de sucursal no es válido.");
  }
  res.json(await listarImpresoras(sucursalId as string | undefined));
}

export async function registrarImpresora(req: Request, res: Response): Promise<void> {
  const datos = validarDatosImpresora(req.body as Partial<NuevaImpresora>);
  const impresora = await crearImpresora(datos);
  res.status(201).json({ mensaje: "Impresora registrada correctamente.", impresora });
}

export async function modificarImpresora(req: Request, res: Response): Promise<void> {
  const id = obtenerUuid(req);
  const datos = validarDatosImpresora(req.body as Partial<NuevaImpresora>);

  const impresora = await actualizarImpresora(id, datos);
  if (!impresora) throw new AppError(404, "La impresora no fue encontrada.");

  res.json({ mensaje: "Impresora actualizada correctamente.", impresora });
}

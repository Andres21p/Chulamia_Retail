import type { Request, Response } from "express";
import {
  actualizarCategoria,
  crearCategoria,
  listarCategorias,
} from "../repositories/categorias.repository.ts";
import type { NuevaCategoria } from "../types/catalogo.ts";
import { AppError } from "../middlewares/error.middleware.ts";
import { obtenerUuid } from "../utils/validadores.ts";

// Límites de las columnas en la tabla categorias
const MAX_NOMBRE = 60; // VARCHAR(60)
const MAX_ORDEN = 32767; // SMALLINT

function validarDatosCategoria(datos: Partial<NuevaCategoria>): Required<NuevaCategoria> {
  if (typeof datos.nombre !== "string" || datos.nombre.trim() === "") {
    throw new AppError(400, "El nombre de la categoría es obligatorio.");
  }

  const nombre = datos.nombre.trim();
  if (nombre.length > MAX_NOMBRE) {
    throw new AppError(400, `El nombre no puede tener más de ${MAX_NOMBRE} caracteres.`);
  }

  const orden = datos.orden === undefined ? 0 : Number(datos.orden);
  if (!Number.isInteger(orden) || orden < 0 || orden > MAX_ORDEN) {
    throw new AppError(400, `El orden debe ser un número entero entre 0 y ${MAX_ORDEN}.`);
  }

  if (datos.activa !== undefined && typeof datos.activa !== "boolean") {
    throw new AppError(400, "El campo 'activa' debe ser verdadero o falso.");
  }

  return { nombre, orden, activa: datos.activa ?? true };
}

// El nombre es UNIQUE en la tabla: traducimos el error de MySQL a un mensaje claro.
async function conNombreUnico<T>(operacion: () => Promise<T>): Promise<T> {
  try {
    return await operacion();
  } catch (error) {
    if ((error as { code?: string }).code === "ER_DUP_ENTRY") {
      throw new AppError(409, "Ya existe una categoría con ese nombre.");
    }
    throw error;
  }
}

export async function obtenerCategorias(_req: Request, res: Response): Promise<void> {
  res.json(await listarCategorias());
}

export async function registrarCategoria(req: Request, res: Response): Promise<void> {
  const datos = validarDatosCategoria(req.body as Partial<NuevaCategoria>);
  const categoria = await conNombreUnico(() => crearCategoria(datos));
  res.status(201).json({ mensaje: "Categoría registrada correctamente.", categoria });
}

export async function modificarCategoria(req: Request, res: Response): Promise<void> {
  const id = obtenerUuid(req);
  const datos = validarDatosCategoria(req.body as Partial<NuevaCategoria>);

  const categoria = await conNombreUnico(() => actualizarCategoria(id, datos));
  if (!categoria) throw new AppError(404, "La categoría no fue encontrada.");

  res.json({ mensaje: "Categoría actualizada correctamente.", categoria });
}

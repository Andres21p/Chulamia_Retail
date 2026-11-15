import type { Request, Response } from "express";
import {
  actualizarProducto,
  buscarProductoPorId,
  crearProducto,
  eliminarProducto,
  listarProductos,
} from "../repositories/productos.repository.ts";
import {
  estadosProductoPermitidos,
  type EstadoProducto,
  type NuevoProducto,
} from "../types/catalogo.ts";
import { AppError } from "../middlewares/error.middleware.ts";
import { esUuidValido, obtenerUuid } from "../utils/validadores.ts";

function esEstadoValido(valor: unknown): valor is EstadoProducto {
  return (
    typeof valor === "string" &&
    estadosProductoPermitidos.includes(valor as EstadoProducto)
  );
}

function validarDatosProducto(datos: Partial<NuevoProducto>): void {
  if (!esUuidValido(datos.categoria_id)) {
    throw new AppError(400, "La categoría seleccionada no es válida.");
  }
  if (typeof datos.sku !== "string" || datos.sku.trim() === "") {
    throw new AppError(400, "El SKU es obligatorio.");
  }
  if (typeof datos.nombre !== "string" || datos.nombre.trim() === "") {
    throw new AppError(400, "El nombre del producto es obligatorio.");
  }

  const precioNormal = Number(datos.precio_normal);
  if (Number.isNaN(precioNormal) || precioNormal < 0) {
    throw new AppError(400, "El precio normal debe ser mayor o igual a 0.");
  }

  if (datos.precio_promocional !== undefined && datos.precio_promocional !== null) {
    const precioPromo = Number(datos.precio_promocional);
    if (Number.isNaN(precioPromo) || precioPromo >= precioNormal) {
      throw new AppError(400, "El precio promocional debe ser menor al precio normal.");
    }
  }

  if (datos.estado !== undefined && !esEstadoValido(datos.estado)) {
    throw new AppError(400, "El estado del producto no es válido.");
  }
}

export async function obtenerProductos(req: Request, res: Response): Promise<void> {
  const { categoria_id, estado, busqueda } = req.query;

  if (categoria_id !== undefined && !esUuidValido(categoria_id)) {
    throw new AppError(400, "El filtro de categoría no es válido.");
  }
  if (estado !== undefined && !esEstadoValido(estado)) {
    throw new AppError(400, "El filtro de estado no es válido.");
  }

  const productos = await listarProductos({
    categoria_id: categoria_id as string | undefined,
    estado: estado as EstadoProducto | undefined,
    busqueda: typeof busqueda === "string" ? busqueda.trim() : undefined,
  });

  res.json(productos);
}

export async function obtenerProducto(req: Request, res: Response): Promise<void> {
  const producto = await buscarProductoPorId(obtenerUuid(req));
  if (!producto) throw new AppError(404, "El producto no fue encontrado.");
  res.json(producto);
}

export async function registrarProducto(req: Request, res: Response): Promise<void> {
  const datos = req.body as Partial<NuevoProducto>;
  validarDatosProducto(datos);

  const producto = await crearProducto({
    ...(datos as NuevoProducto),
    sku: datos.sku!.trim(),
    nombre: datos.nombre!.trim(),
  });

  res.status(201).json({ mensaje: "Producto registrado correctamente.", producto });
}

export async function modificarProducto(req: Request, res: Response): Promise<void> {
  const id = obtenerUuid(req);
  const datos = req.body as Partial<NuevoProducto>;
  validarDatosProducto(datos);

  const producto = await actualizarProducto(id, {
    ...(datos as NuevoProducto),
    sku: datos.sku!.trim(),
    nombre: datos.nombre!.trim(),
  });

  if (!producto) throw new AppError(404, "El producto no fue encontrado.");
  res.json({ mensaje: "Producto actualizado correctamente.", producto });
}

export async function borrarProducto(req: Request, res: Response): Promise<void> {
  if (!(await eliminarProducto(obtenerUuid(req)))) {
    throw new AppError(404, "El producto no fue encontrado.");
  }
  res.status(204).send();
}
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
import { usuarioDe } from "../middlewares/auth.middleware.ts";
import { esUuidValido, obtenerUuid } from "../utils/validadores.ts";

// Los cajeros no ven el precio de costo
function paraRol<T extends { precio_costo?: number }>(req: Request, producto: T): T | Omit<T, "precio_costo"> {
  if (usuarioDe(req).rol !== "cajero") return producto;
  const { precio_costo: _oculto, ...sinCosto } = producto;
  void _oculto;
  return sinCosto;
}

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

  const precioCosto = Number(datos.precio_costo);
  if (datos.precio_costo === undefined || datos.precio_costo === null || Number.isNaN(precioCosto) || precioCosto < 0) {
    throw new AppError(400, "El precio de costo es obligatorio y debe ser mayor o igual a 0.");
  }

  const precioNormal = Number(datos.precio_normal);
  if (Number.isNaN(precioNormal) || precioNormal < 0) {
    throw new AppError(400, "El precio de venta debe ser mayor o igual a 0.");
  }
  // Se permite vender por debajo del costo (ej. liquidación); el frontend lo advierte.

  if (datos.precio_promocional !== undefined && datos.precio_promocional !== null) {
    const precioPromo = Number(datos.precio_promocional);
    if (Number.isNaN(precioPromo) || precioPromo >= precioNormal) {
      throw new AppError(400, "El precio promocional debe ser menor al precio de venta.");
    }
  }

  const stockMinimo = Number(datos.stock_minimo ?? 0);
  if (!Number.isInteger(stockMinimo) || stockMinimo < 0) {
    throw new AppError(400, "El stock mínimo debe ser un número entero mayor o igual a 0.");
  }
  if (datos.stock_maximo !== undefined && datos.stock_maximo !== null) {
    const stockMaximo = Number(datos.stock_maximo);
    if (!Number.isInteger(stockMaximo) || stockMaximo <= 0) {
      throw new AppError(400, "El stock máximo debe ser un número entero mayor a 0.");
    }
    if (stockMaximo < stockMinimo) {
      throw new AppError(400, "El stock máximo no puede ser menor al stock mínimo.");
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

  res.json(productos.map((p) => paraRol(req, p)));
}

export async function obtenerProducto(req: Request, res: Response): Promise<void> {
  const producto = await buscarProductoPorId(obtenerUuid(req));
  if (!producto) throw new AppError(404, "El producto no fue encontrado.");
  res.json(paraRol(req, producto));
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
  let borrado: boolean;
  try {
    borrado = await eliminarProducto(obtenerUuid(req));
  } catch (error) {
    // Tiene existencias, movimientos o ventas que lo referencian
    if ((error as { code?: string }).code === "ER_ROW_IS_REFERENCED_2") {
      throw new AppError(
        409,
        "Este producto ya tiene inventario, movimientos o ventas registradas y no se puede borrar. " +
          "Márcalo como descontinuado para retirarlo de la venta.",
      );
    }
    throw error;
  }
  if (!borrado) throw new AppError(404, "El producto no fue encontrado.");
  res.status(204).send();
}
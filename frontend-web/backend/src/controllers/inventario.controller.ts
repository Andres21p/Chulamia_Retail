import type { Request, Response } from "express";
import {
  listarExistenciasPorSucursal,
  registrarMovimientoConTransaccion,
} from "../repositories/inventario.repository.ts";
import type { NuevoMovimientoInventario } from "../types/inventario.ts";
import { AppError } from "../middlewares/error.middleware.ts";
import { esUuidValido, obtenerUuid } from "../utils/validadores.ts";

export async function obtenerExistenciasSucursal(
  req: Request,
  res: Response,
): Promise<void> {
  const sucursalId = obtenerUuid(req, "sucursalId");
  const soloBajoStock = req.query.bajoStock === "true";

  const existencias = await listarExistenciasPorSucursal(sucursalId, soloBajoStock);
  res.json(existencias);
}

export async function crearMovimientoInventario(
  req: Request,
  res: Response,
): Promise<void> {
  const datos = req.body as Partial<NuevoMovimientoInventario>;

  if (
    !esUuidValido(datos.producto_id) ||
    !esUuidValido(datos.sucursal_id) ||
    !esUuidValido(datos.usuario_id)
  ) {
    throw new AppError(400, "Los UUID de producto, sucursal y usuario son obligatorios.");
  }

  if (!datos.tipo || !["entrada", "ajuste", "merma"].includes(datos.tipo)) {
    throw new AppError(400, "El tipo debe ser 'entrada', 'ajuste' o 'merma'.");
  }

  const cantidad = Number(datos.cantidad);
  if (!Number.isInteger(cantidad) || cantidad === 0) {
    throw new AppError(400, "La cantidad debe ser un número entero distinto de 0.");
  }

  if (datos.tipo === "entrada" && cantidad < 0) {
    throw new AppError(400, "Una entrada de inventario debe tener cantidad positiva.");
  }

  if (datos.tipo === "merma" && cantidad > 0) {
    throw new AppError(400, "Una merma debe enviarse con cantidad negativa (ej. -2).");
  }

  const resultado = await registrarMovimientoConTransaccion({
    producto_id: datos.producto_id,
    sucursal_id: datos.sucursal_id,
    tipo: datos.tipo,
    cantidad,
    usuario_id: datos.usuario_id,
    motivo: datos.motivo,
  });

  res.status(201).json({
    mensaje: "Movimiento de inventario registrado.",
    ...resultado,
  });
}
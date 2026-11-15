// src/controllers/venta.controller.ts
import type { Request, Response } from "express";
import { registrarVentaCompleta } from "../repositories/ventas.repository.ts";
import type { NuevaVentaCompleta } from "../types/venta.ts";
import { AppError } from "../middlewares/error.middleware.ts";
import { esUuidValido } from "../utils/validadores.ts";

export async function crearVenta(req: Request, res: Response): Promise<void> {
  const datos = req.body as Partial<NuevaVentaCompleta>;

  if (
    !esUuidValido(datos.sucursal_id) ||
    !esUuidValido(datos.turno_id) ||
    !esUuidValido(datos.cajero_id)
  ) {
    throw new AppError(400, "Los UUID de sucursal, turno y cajero son obligatorios.");
  }

  if (typeof datos.folio !== "string" || datos.folio.trim() === "") {
    throw new AppError(400, "El folio de venta es obligatorio.");
  }

  if (!Array.isArray(datos.items) || datos.items.length === 0) {
    throw new AppError(400, "La venta debe incluir al menos un producto.");
  }

  if (!Array.isArray(datos.pagos) || datos.pagos.length === 0) {
    throw new AppError(400, "La venta debe incluir al menos un pago.");
  }

  const resultado = await registrarVentaCompleta(datos as NuevaVentaCompleta);
  res.status(201).json({ mensaje: "Venta registrada correctamente.", ...resultado });
}
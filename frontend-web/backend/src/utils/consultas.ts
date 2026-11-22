import type { Request } from "express";
import { AppError } from "../middlewares/error.middleware.ts";
import { usuarioDe } from "../middlewares/auth.middleware.ts";
import { esUuidValido } from "./validadores.ts";

// Sucursal a consultar en reportes: el cajero siempre ve la suya;
// admin y gerente pueden pedir otra con ?sucursalId=
export function sucursalDeConsulta(req: Request): string {
  const usuario = usuarioDe(req);
  const pedida = req.query.sucursalId;

  if (usuario.rol === "cajero" || pedida === undefined || pedida === "") {
    if (!usuario.sucursal_id) throw new AppError(400, "Elige una sucursal para consultar.");
    return usuario.sucursal_id;
  }
  if (!esUuidValido(pedida)) throw new AppError(400, "La sucursal no es válida.");
  return pedida;
}

// ?fecha=AAAA-MM-DD (opcional; sin ella se usa el día de hoy del servidor)
export function fechaDeConsulta(req: Request): string | null {
  const fecha = req.query.fecha;
  if (fecha === undefined || fecha === "") return null;
  if (typeof fecha !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(fecha) || Number.isNaN(Date.parse(fecha))) {
    throw new AppError(400, "La fecha debe tener el formato AAAA-MM-DD.");
  }
  return fecha;
}

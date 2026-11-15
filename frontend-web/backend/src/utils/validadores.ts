import type { Request } from "express";
import { AppError } from "../middlewares/error.middleware.ts";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function esUuidValido(valor: unknown): valor is string {
  return typeof valor === "string" && UUID_REGEX.test(valor);
}

export function obtenerUuid(req: Request, param = "id"): string {
  const valor = req.params[param];
  if (!esUuidValido(valor)) {
    throw new AppError(400, `El identificador '${param}' no tiene formato UUID válido.`);
  }
  return valor;
}
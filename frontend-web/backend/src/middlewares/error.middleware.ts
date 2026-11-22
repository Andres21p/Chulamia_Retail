import type { NextFunction, Request, Response } from "express";

export class AppError extends Error {
  public readonly statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

interface MysqlError extends Error {
  code?: string;
}

export function errorMiddleware(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  void _next;

  if (err instanceof AppError) {
    res.status(err.statusCode).json({ mensaje: err.message });
    return;
  }

  const mysqlErr = err as MysqlError;

  if (mysqlErr.code === "ER_DUP_ENTRY") {
    res.status(409).json({
      mensaje: "Ya existe un registro con esos datos únicos (SKU, código o folio).",
    });
    return;
  }

  if (mysqlErr.code === "ER_NO_REFERENCED_ROW_2") {
    res.status(400).json({
      mensaje: "Uno de los identificadores relacionados no existe en la base de datos.",
    });
    return;
  }

  if (mysqlErr.code === "ER_ROW_IS_REFERENCED_2") {
    res.status(409).json({
      mensaje: "No se puede borrar porque tiene registros relacionados. Desactívalo en lugar de borrarlo.",
    });
    return;
  }

  if (mysqlErr.code === "ER_CHECK_CONSTRAINT_VIOLATED") {
    res.status(400).json({
      mensaje: "Los valores enviados incumplen las reglas de validación.",
    });
    return;
  }

  console.error("Error no controlado:", err);
  res.status(500).json({ mensaje: "Error interno del servidor." });
}
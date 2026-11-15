import type { RequestHandler } from "express";

type FuncionAsincrona = (
  ...argumentos: Parameters<RequestHandler>
) => Promise<void>;

export const asyncHandler = (
  funcion: FuncionAsincrona,
): RequestHandler => (req, res, next) => {
  void funcion(req, res, next).catch(next);
};
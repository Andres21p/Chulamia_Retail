import type { NextFunction, Request, Response } from "express";
import { verificarToken } from "../config/jwt.ts";
import { buscarUsuarioActivo } from "../repositories/usuarios.repository.ts";
import type { Rol } from "../types/auth.ts";
import { AppError } from "./error.middleware.ts";

// Exige un token válido ("Authorization: Bearer <token>") de un usuario activo
export async function requiereSesion(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const [tipo, token] = (req.headers.authorization ?? "").split(" ");
    const usuarioId = tipo === "Bearer" && token ? verificarToken(token) : null;
    if (!usuarioId) throw new AppError(401, "Tu sesión expiró o no es válida. Inicia sesión de nuevo.");

    const usuario = await buscarUsuarioActivo(usuarioId);
    if (!usuario) throw new AppError(401, "Tu usuario ya no está activo. Inicia sesión de nuevo.");

    req.usuario = usuario;
    next();
  } catch (error) {
    next(error);
  }
}

// Exige uno de los roles indicados (usar después de requiereSesion)
export function requiereRol(...roles: Rol[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.usuario || !roles.includes(req.usuario.rol)) {
      next(new AppError(403, "No tienes permiso para realizar esta acción."));
      return;
    }
    next();
  };
}

export const soloAdminOGerente = requiereRol("admin", "gerente");

// Para controladores: el usuario siempre existe después de requiereSesion
export function usuarioDe(req: Request) {
  if (!req.usuario) throw new AppError(401, "Inicia sesión para continuar.");
  return req.usuario;
}

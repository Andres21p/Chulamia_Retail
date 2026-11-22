import type { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { firmarToken } from "../config/jwt.ts";
import { buscarParaLogin, registrarAcceso } from "../repositories/usuarios.repository.ts";
import { AppError } from "../middlewares/error.middleware.ts";
import { usuarioDe } from "../middlewares/auth.middleware.ts";

// Mismo mensaje si el correo no existe o la contraseña es incorrecta,
// para no revelar qué correos están registrados.
const CREDENCIALES_INVALIDAS = "Correo o contraseña incorrectos.";

// Hash de relleno: si el correo no existe se compara igual, para que
// la respuesta tarde lo mismo y no delate qué correos existen.
const HASH_RELLENO = bcrypt.hashSync("relleno-sin-usuario", 12);

export async function iniciarSesion(req: Request, res: Response): Promise<void> {
  const { email, password } = (req.body ?? {}) as { email?: unknown; password?: unknown };

  if (typeof email !== "string" || email.trim() === "" || typeof password !== "string" || password === "") {
    throw new AppError(400, "Escribe tu correo y tu contraseña.");
  }

  const encontrado = await buscarParaLogin(email.trim());
  const coincide = await bcrypt.compare(password, encontrado?.passwordHash ?? HASH_RELLENO);

  if (!encontrado || !coincide) throw new AppError(401, CREDENCIALES_INVALIDAS);
  if (!encontrado.activo) throw new AppError(403, "Tu usuario está desactivado. Habla con un administrador.");

  await registrarAcceso(encontrado.usuario.id);

  res.json({
    token: firmarToken(encontrado.usuario.id),
    usuario: encontrado.usuario,
  });
}

export async function obtenerPerfil(req: Request, res: Response): Promise<void> {
  res.json(usuarioDe(req));
}

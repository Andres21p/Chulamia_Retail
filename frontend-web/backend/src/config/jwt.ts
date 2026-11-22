import jwt, { type SignOptions } from "jsonwebtoken";
import "dotenv/config";

const SECRETO = process.env.JWT_SECRET ?? "";
const EXPIRA = (process.env.JWT_EXPIRA ?? "12h") as SignOptions["expiresIn"];

if (SECRETO.length < 32) {
  throw new Error(
    "Falta JWT_SECRET en backend/.env (mínimo 32 caracteres). Genera uno con: " +
      "node -e \"console.log(require('crypto').randomBytes(48).toString('base64url'))\"",
  );
}

export function firmarToken(usuarioId: string): string {
  return jwt.sign({}, SECRETO, { subject: usuarioId, expiresIn: EXPIRA });
}

// Devuelve el id del usuario o null si el token no es válido o expiró
export function verificarToken(token: string): string | null {
  try {
    const datos = jwt.verify(token, SECRETO);
    return typeof datos === "object" && typeof datos.sub === "string" ? datos.sub : null;
  } catch {
    return null;
  }
}

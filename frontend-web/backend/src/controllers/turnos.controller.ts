import type { Request, Response } from "express";
import {
  abrirTurno,
  buscarTurnoAbierto,
  buscarTurnoPorId,
  calcularResumen,
  cerrarTurno,
  listarCierres,
} from "../repositories/turnos.repository.ts";
import { fechaDeConsulta, sucursalDeConsulta } from "../utils/consultas.ts";
import { AppError } from "../middlewares/error.middleware.ts";
import { usuarioDe } from "../middlewares/auth.middleware.ts";
import { esUuidValido, obtenerUuid } from "../utils/validadores.ts";
import type { UsuarioSesion } from "../types/auth.ts";
import { nombresTurno, type NombreTurno } from "../types/turnos.ts";

const MAX_MONTO = 1_000_000;
const MAX_NOTAS = 500;

// El cajero solo opera la caja de su propia sucursal; admin y gerente, cualquiera
function validarSucursal(usuario: UsuarioSesion, sucursalId: unknown): string {
  if (!esUuidValido(sucursalId)) throw new AppError(400, "La sucursal no es válida.");
  if (usuario.rol === "cajero" && sucursalId !== usuario.sucursal_id) {
    throw new AppError(403, "Solo puedes operar la caja de tu propia sucursal.");
  }
  return sucursalId;
}

function monto(valor: unknown, campo: string): number {
  const n = Number(valor);
  if (valor === undefined || valor === null || valor === "" || !Number.isFinite(n) || n < 0 || n > MAX_MONTO) {
    throw new AppError(400, `${campo} debe ser una cantidad entre 0 y ${MAX_MONTO.toLocaleString("es-MX")}.`);
  }
  return Math.round(n * 100) / 100;
}

// GET /api/turnos/activo?sucursalId=...  → { turno, resumen } o null
export async function obtenerTurnoActivo(req: Request, res: Response): Promise<void> {
  const usuario = usuarioDe(req);
  const sucursalId = validarSucursal(usuario, req.query.sucursalId ?? usuario.sucursal_id);

  const turno = await buscarTurnoAbierto(sucursalId);
  res.json(turno ? await calcularResumen(turno) : null);
}

// POST /api/turnos/abrir  { sucursal_id, nombre, fondo_inicial }
export async function abrirCaja(req: Request, res: Response): Promise<void> {
  const usuario = usuarioDe(req);
  const cuerpo = (req.body ?? {}) as Record<string, unknown>;

  const sucursalId = validarSucursal(usuario, cuerpo.sucursal_id ?? usuario.sucursal_id);

  // Solo Matutino o Vespertino. Si se abre Matutino después de las 16:00,
  // el repositorio lo pasa a Vespertino al consultarlo.
  const nombre = cuerpo.nombre as NombreTurno;
  if (!nombresTurno.includes(nombre)) {
    throw new AppError(400, `El turno debe ser ${nombresTurno.join(" o ")}.`);
  }

  const turno = await abrirTurno({
    sucursal_id: sucursalId,
    usuario_id: usuario.id,
    nombre,
    fondo_inicial: monto(cuerpo.fondo_inicial, "El fondo inicial"),
  });

  res.status(201).json({ mensaje: "Caja abierta.", ...(await calcularResumen(turno)) });
}

// GET /api/turnos/cierres?fecha=AAAA-MM-DD&sucursalId=...  → cierres del día
export async function obtenerCierres(req: Request, res: Response): Promise<void> {
  res.json(await listarCierres(sucursalDeConsulta(req), fechaDeConsulta(req)));
}

// GET /api/turnos/:id/resumen  → totales actuales para el arqueo
export async function obtenerResumen(req: Request, res: Response): Promise<void> {
  const usuario = usuarioDe(req);
  const turno = await buscarTurnoPorId(obtenerUuid(req));
  if (!turno) throw new AppError(404, "El turno no fue encontrado.");
  validarSucursal(usuario, turno.sucursal_id);

  res.json(await calcularResumen(turno));
}

// POST /api/turnos/:id/cerrar  { efectivo_contado, notas }
export async function cerrarCaja(req: Request, res: Response): Promise<void> {
  const usuario = usuarioDe(req);
  const turnoId = obtenerUuid(req);
  const cuerpo = (req.body ?? {}) as Record<string, unknown>;

  const turno = await buscarTurnoPorId(turnoId);
  if (!turno) throw new AppError(404, "El turno no fue encontrado.");
  validarSucursal(usuario, turno.sucursal_id);

  let notas: string | null = null;
  if (cuerpo.notas !== undefined && cuerpo.notas !== null) {
    if (typeof cuerpo.notas !== "string") throw new AppError(400, "Las notas deben ser texto.");
    notas = cuerpo.notas.trim().slice(0, MAX_NOTAS) || null;
  }

  const resultado = await cerrarTurno({
    turno_id: turnoId,
    usuario_id: usuario.id,
    efectivo_contado: monto(cuerpo.efectivo_contado, "El efectivo contado"),
    notas,
  });

  res.json({ mensaje: "Caja cerrada.", ...resultado });
}

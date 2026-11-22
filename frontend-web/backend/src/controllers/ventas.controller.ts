import type { Request, Response } from "express";
import { buscarTicket, listarVentas, registrarVenta } from "../repositories/ventas.repository.ts";
import { fechaDeConsulta, sucursalDeConsulta } from "../utils/consultas.ts";
import {
  metodosPagoPermitidos,
  type MetodoPago,
  type NuevaVentaInput,
  type PagoVentaInput,
} from "../types/venta.ts";
import { AppError } from "../middlewares/error.middleware.ts";
import { usuarioDe } from "../middlewares/auth.middleware.ts";
import { esUuidValido, obtenerUuid } from "../utils/validadores.ts";

const MAX_RENGLONES = 100;
const MAX_CANTIDAD = 999;
const MAX_PAGOS = 5;
const MAX_MONTO = 1_000_000;

function validarVenta(cuerpo: unknown): NuevaVentaInput {
  const datos = (cuerpo ?? {}) as Record<string, unknown>;

  if (!Array.isArray(datos.items) || datos.items.length === 0) {
    throw new AppError(400, "El ticket está vacío. Agrega al menos un producto.");
  }
  if (datos.items.length > MAX_RENGLONES) {
    throw new AppError(400, `Un ticket puede tener como máximo ${MAX_RENGLONES} renglones.`);
  }

  const items = datos.items.map((bruto, i) => {
    const item = (bruto ?? {}) as Record<string, unknown>;
    if (!esUuidValido(item.producto_id)) throw new AppError(400, `El producto del renglón ${i + 1} no es válido.`);
    const cantidad = Number(item.cantidad);
    if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > MAX_CANTIDAD) {
      throw new AppError(400, `La cantidad del renglón ${i + 1} debe ser un entero entre 1 y ${MAX_CANTIDAD}.`);
    }
    return { producto_id: item.producto_id, cantidad };
  });

  if (!Array.isArray(datos.pagos) || datos.pagos.length === 0) {
    throw new AppError(400, "Indica cómo se pagó la venta.");
  }
  if (datos.pagos.length > MAX_PAGOS) {
    throw new AppError(400, `Una venta puede tener como máximo ${MAX_PAGOS} pagos.`);
  }

  const pagos = datos.pagos.map((bruto): PagoVentaInput => {
    const pago = (bruto ?? {}) as Record<string, unknown>;
    if (!metodosPagoPermitidos.includes(pago.metodo as MetodoPago)) {
      throw new AppError(400, "La forma de pago debe ser efectivo, tarjeta o transferencia/QR.");
    }
    const monto = Number(pago.monto);
    if (!Number.isFinite(monto) || monto <= 0 || monto > MAX_MONTO) {
      throw new AppError(400, "El monto de cada pago debe ser mayor que 0.");
    }
    let recibido: number | null = null;
    if (pago.recibido !== undefined && pago.recibido !== null && pago.recibido !== "") {
      recibido = Number(pago.recibido);
      if (!Number.isFinite(recibido) || recibido < 0 || recibido > MAX_MONTO) {
        throw new AppError(400, "El efectivo recibido no es válido.");
      }
    }
    const referencia =
      typeof pago.referencia === "string" && pago.referencia.trim() !== ""
        ? pago.referencia.trim().slice(0, 60)
        : null;
    return { metodo: pago.metodo as MetodoPago, monto, recibido, referencia };
  });

  return { items, pagos };
}

// POST /api/ventas  → cobra en la caja abierta de la sucursal del usuario
export async function crearVenta(req: Request, res: Response): Promise<void> {
  const usuario = usuarioDe(req);
  if (!usuario.sucursal_id) {
    throw new AppError(403, "Tu usuario no tiene una sucursal asignada; no puede cobrar.");
  }

  const ticket = await registrarVenta(usuario.sucursal_id, usuario.id, validarVenta(req.body));
  res.status(201).json({ mensaje: "Venta registrada.", ticket });
}

// GET /api/ventas?fecha=AAAA-MM-DD&sucursalId=...  → ventas del día
export async function obtenerVentas(req: Request, res: Response): Promise<void> {
  res.json(await listarVentas(sucursalDeConsulta(req), fechaDeConsulta(req)));
}

// GET /api/ventas/:id  → ticket (cajeros: solo de su sucursal)
export async function obtenerTicket(req: Request, res: Response): Promise<void> {
  const usuario = usuarioDe(req);
  const ticket = await buscarTicket(obtenerUuid(req));
  if (!ticket || (usuario.rol === "cajero" && ticket.sucursal_id !== usuario.sucursal_id)) {
    throw new AppError(404, "La venta no fue encontrada.");
  }
  res.json(ticket);
}

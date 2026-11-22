import { randomUUID } from "node:crypto";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { pool } from "../config/database.ts";
import type { NuevaVentaInput, Ticket, TicketItem, TicketPago, VentaResumen } from "../types/venta.ts";
import { AppError } from "../middlewares/error.middleware.ts";

// Todo el dinero se calcula en centavos (enteros) para evitar errores de redondeo
const aCentavos = (n: number) => Math.round(Number(n) * 100);
const aPesos = (c: number) => c / 100;

/**
 * Registra una venta completa en una sola transacción:
 * caja abierta → precios de la base → stock → folio → venta, partidas,
 * descuento de existencias, movimientos de inventario y pagos.
 * No hay IVA: el total es la suma de los precios de venta.
 */
export async function registrarVenta(
  sucursalId: string,
  cajeroId: string,
  datos: NuevaVentaInput,
): Promise<Ticket> {
  const conexion = await pool.getConnection();

  try {
    await conexion.beginTransaction();

    // 1. Caja abierta de la sucursal. Bloquear el turno ordena las ventas de la
    //    sucursal (folio consecutivo) y evita cerrar la caja a mitad de un cobro.
    const [turnos] = await conexion.execute<RowDataPacket[]>(
      `SELECT id FROM turnos WHERE sucursal_id = ? AND estado = 'abierto' FOR UPDATE`,
      [sucursalId],
    );
    const turnoId = turnos[0]?.id as string | undefined;
    if (!turnoId) throw new AppError(409, "La caja está cerrada. Abre la caja para poder cobrar.");

    // 2. Juntar renglones repetidos del mismo producto
    const cantidades = new Map<string, number>();
    for (const item of datos.items) {
      cantidades.set(item.producto_id, (cantidades.get(item.producto_id) ?? 0) + item.cantidad);
    }
    const ids = [...cantidades.keys()];

    // 3. Productos y precios desde la base (nunca desde el navegador)
    const [productos] = await conexion.execute<RowDataPacket[]>(
      `SELECT id, sku, nombre, precio_normal, estado
       FROM productos WHERE id IN (${ids.map(() => "?").join(", ")})`,
      ids,
    );
    const porId = new Map(productos.map((p) => [p.id as string, p]));

    let totalCentavos = 0;
    const partidas: { producto_id: string; cantidad: number; precioCent: number; totalCent: number; nombre: string }[] = [];

    for (const [productoId, cantidad] of cantidades) {
      const p = porId.get(productoId);
      if (!p) throw new AppError(400, "Uno de los productos ya no existe. Actualiza la pantalla.");
      if (p.estado === "descontinuado") {
        throw new AppError(409, `"${p.nombre}" está descontinuado y no se puede vender.`);
      }

      // 4. Stock (bloqueado hasta terminar la venta)
      const [stock] = await conexion.execute<RowDataPacket[]>(
        `SELECT cantidad FROM existencias WHERE producto_id = ? AND sucursal_id = ? FOR UPDATE`,
        [productoId, sucursalId],
      );
      const disponible = Number(stock[0]?.cantidad ?? 0);
      if (disponible < cantidad) {
        throw new AppError(
          409,
          `No hay suficiente "${p.nombre}". Disponible: ${disponible}, en el ticket: ${cantidad}.`,
        );
      }

      const precioCent = aCentavos(p.precio_normal);
      const totalCent = precioCent * cantidad;
      totalCentavos += totalCent;
      partidas.push({ producto_id: productoId, cantidad, precioCent, totalCent, nombre: p.nombre });
    }

    // 5. Pagos: deben sumar exactamente el total; el cambio lo calcula el servidor
    const pagos = datos.pagos.map((pago) => {
      const montoCent = aCentavos(pago.monto);
      if (pago.metodo !== "efectivo") {
        return { ...pago, montoCent, recibidoCent: null as number | null, cambioCent: null as number | null };
      }
      const recibidoCent = pago.recibido == null ? montoCent : aCentavos(pago.recibido);
      if (recibidoCent < montoCent) {
        throw new AppError(400, "El efectivo recibido no alcanza para cubrir el pago.");
      }
      return { ...pago, montoCent, recibidoCent, cambioCent: recibidoCent - montoCent };
    });

    const pagadoCent = pagos.reduce((s, p) => s + p.montoCent, 0);
    if (pagadoCent !== totalCentavos) {
      throw new AppError(
        400,
        `Los pagos ($${aPesos(pagadoCent).toFixed(2)}) no coinciden con el total ($${aPesos(totalCentavos).toFixed(2)}).`,
      );
    }

    // 6. Folio consecutivo por sucursal (000001, 000002, ...)
    const [conteo] = await conexion.execute<RowDataPacket[]>(
      `SELECT COUNT(*) AS n FROM ventas WHERE sucursal_id = ?`,
      [sucursalId],
    );
    const folio = String(Number(conteo[0]?.n ?? 0) + 1).padStart(6, "0");

    // 7. Venta (sin IVA ni descuentos)
    const ventaId = randomUUID();
    const total = aPesos(totalCentavos);
    await conexion.execute<ResultSetHeader>(
      `INSERT INTO ventas (
        id, folio, sucursal_id, turno_id, cajero_id, estado,
        subtotal, descuento_promos, iva, total, completada_en
      ) VALUES (?, ?, ?, ?, ?, 'completada', ?, 0, 0, ?, NOW())`,
      [ventaId, folio, sucursalId, turnoId, cajeroId, total, total],
    );

    // 8. Partidas, descuento de stock y bitácora de inventario
    for (const partida of partidas) {
      await conexion.execute<ResultSetHeader>(
        `INSERT INTO venta_items (
          id, venta_id, producto_id, promocion_id, cantidad, precio_unitario, descuento, total_linea
        ) VALUES (?, ?, ?, NULL, ?, ?, 0, ?)`,
        [randomUUID(), ventaId, partida.producto_id, partida.cantidad, aPesos(partida.precioCent), aPesos(partida.totalCent)],
      );

      await conexion.execute<ResultSetHeader>(
        `UPDATE existencias SET cantidad = cantidad - ? WHERE producto_id = ? AND sucursal_id = ?`,
        [partida.cantidad, partida.producto_id, sucursalId],
      );

      await conexion.execute<ResultSetHeader>(
        `INSERT INTO movimientos_inventario (
          id, producto_id, sucursal_id, tipo, cantidad, venta_id, usuario_id, motivo
        ) VALUES (?, ?, ?, 'venta', ?, ?, ?, ?)`,
        [randomUUID(), partida.producto_id, sucursalId, -partida.cantidad, ventaId, cajeroId, `Venta folio ${folio}`],
      );
    }

    // 9. Pagos
    for (const pago of pagos) {
      await conexion.execute<ResultSetHeader>(
        `INSERT INTO pagos (id, venta_id, metodo, monto, referencia, recibido, cambio)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          randomUUID(),
          ventaId,
          pago.metodo,
          aPesos(pago.montoCent),
          pago.referencia?.trim() || null,
          pago.recibidoCent === null ? null : aPesos(pago.recibidoCent),
          pago.cambioCent === null ? null : aPesos(pago.cambioCent),
        ],
      );
    }

    await conexion.commit();

    const ticket = await buscarTicket(ventaId);
    if (!ticket) throw new Error("La venta se guardó, pero no pudo recuperarse.");
    return ticket;
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    conexion.release();
  }
}

// Ventas de una sucursal en un día (sin fecha: hoy, según el reloj de MySQL)
export async function listarVentas(sucursalId: string, fecha: string | null): Promise<VentaResumen[]> {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT v.id, v.folio, v.estado, v.total, v.creada_en,
            u.nombre AS cajero_nombre, t.nombre AS turno_nombre,
            (SELECT COALESCE(SUM(vi.cantidad), 0) FROM venta_items vi WHERE vi.venta_id = v.id) AS articulos,
            (SELECT GROUP_CONCAT(DISTINCT p.metodo ORDER BY p.metodo) FROM pagos p WHERE p.venta_id = v.id) AS metodos
     FROM ventas v
     INNER JOIN usuarios u ON u.id = v.cajero_id
     INNER JOIN turnos t ON t.id = v.turno_id
     WHERE v.sucursal_id = ? AND DATE(v.creada_en) = COALESCE(?, CURDATE())
     ORDER BY v.creada_en DESC, v.folio DESC
     LIMIT 1000`,
    [sucursalId, fecha],
  );

  return rows.map((r) => ({
    id: r.id,
    folio: r.folio,
    estado: r.estado,
    total: Number(r.total),
    articulos: Number(r.articulos),
    creada_en: r.creada_en,
    cajero_nombre: r.cajero_nombre,
    turno_nombre: r.turno_nombre,
    metodos: r.metodos ? (String(r.metodos).split(",") as VentaResumen["metodos"]) : [],
  }));
}

// Ticket completo de una venta (para mostrar o reimprimir)
export async function buscarTicket(ventaId: string): Promise<Ticket | null> {
  const [ventas] = await pool.execute<RowDataPacket[]>(
    `SELECT v.id, v.folio, v.estado, v.total, v.completada_en,
            v.sucursal_id, s.nombre AS sucursal_nombre,
            v.turno_id, t.nombre AS turno_nombre,
            v.cajero_id, u.nombre AS cajero_nombre
     FROM ventas v
     INNER JOIN sucursales s ON s.id = v.sucursal_id
     INNER JOIN turnos t ON t.id = v.turno_id
     INNER JOIN usuarios u ON u.id = v.cajero_id
     WHERE v.id = ?`,
    [ventaId],
  );
  const v = ventas[0];
  if (!v) return null;

  const [items] = await pool.execute<RowDataPacket[]>(
    `SELECT vi.producto_id, p.sku, p.nombre, p.tono, vi.cantidad, vi.precio_unitario, vi.total_linea
     FROM venta_items vi
     INNER JOIN productos p ON p.id = vi.producto_id
     WHERE vi.venta_id = ?
     ORDER BY p.nombre`,
    [ventaId],
  );

  const [pagos] = await pool.execute<RowDataPacket[]>(
    `SELECT metodo, monto, recibido, cambio, referencia FROM pagos WHERE venta_id = ? ORDER BY creado_en`,
    [ventaId],
  );

  const num = (x: unknown) => (x === null || x === undefined ? null : Number(x));
  const ticketItems: TicketItem[] = items.map((i) => ({
    producto_id: i.producto_id,
    sku: i.sku,
    nombre: i.nombre,
    tono: i.tono,
    cantidad: Number(i.cantidad),
    precio_unitario: Number(i.precio_unitario),
    total_linea: Number(i.total_linea),
  }));

  return {
    id: v.id,
    folio: v.folio,
    estado: v.estado,
    sucursal_id: v.sucursal_id,
    sucursal_nombre: v.sucursal_nombre,
    turno_id: v.turno_id,
    turno_nombre: v.turno_nombre,
    cajero_id: v.cajero_id,
    cajero_nombre: v.cajero_nombre,
    total: Number(v.total),
    articulos: ticketItems.reduce((s, i) => s + i.cantidad, 0),
    completada_en: v.completada_en,
    items: ticketItems,
    pagos: pagos.map(
      (p): TicketPago => ({
        metodo: p.metodo,
        monto: Number(p.monto),
        recibido: num(p.recibido),
        cambio: num(p.cambio),
        referencia: p.referencia,
      }),
    ),
  };
}

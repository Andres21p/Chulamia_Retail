import { randomUUID } from "node:crypto";
import type { PoolConnection, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { pool } from "../config/database.ts";
import {
  HORARIOS_TURNO,
  type CierreCaja,
  type CierreConTurno,
  type ResumenTurno,
  type Turno,
} from "../types/turnos.ts";
import { AppError } from "../middlewares/error.middleware.ts";

type TurnoRow = Turno & RowDataPacket;
type Consultor = Pick<PoolConnection, "execute">;

const SELECT_TURNO = `
  SELECT t.id, t.sucursal_id, s.nombre AS sucursal_nombre,
         t.usuario_id, u.nombre AS usuario_nombre,
         t.nombre, t.fondo_inicial, t.estado, t.abierto_en, t.cerrado_en
  FROM turnos t
  INNER JOIN sucursales s ON s.id = t.sucursal_id
  INNER JOIN usuarios u ON u.id = t.usuario_id
`;

function normalizarTurno(row: TurnoRow): Turno {
  return { ...row, fondo_inicial: Number(row.fondo_inicial) } as Turno;
}

const redondear = (n: number) => Math.round(n * 100) / 100;

// Si una caja Matutina sigue abierta después de las 16:00 (o desde otro día),
// pasa automáticamente a Vespertino. Es la misma caja: no se cierra ni se pierde nada.
// Se ejecuta antes de leer turnos, así cualquier consulta ve el nombre correcto.
async function aplicarCambioDeTurno(db: Consultor = pool): Promise<void> {
  const fin = `${HORARIOS_TURNO.Matutino.fin}:00`;
  await db.execute(
    `UPDATE turnos SET nombre = 'Vespertino'
     WHERE estado = 'abierto' AND nombre = 'Matutino'
       AND (CURTIME() >= ? OR DATE(abierto_en) < CURDATE())`,
    [fin],
  );
}

export async function buscarTurnoAbierto(sucursalId: string): Promise<Turno | null> {
  await aplicarCambioDeTurno();
  const [rows] = await pool.execute<TurnoRow[]>(
    `${SELECT_TURNO} WHERE t.sucursal_id = ? AND t.estado = 'abierto'`,
    [sucursalId],
  );
  return rows[0] ? normalizarTurno(rows[0]) : null;
}

export async function buscarTurnoPorId(id: string, db: Consultor = pool): Promise<Turno | null> {
  await aplicarCambioDeTurno(db);
  const [rows] = await db.execute<TurnoRow[]>(`${SELECT_TURNO} WHERE t.id = ?`, [id]);
  return rows[0] ? normalizarTurno(rows[0]) : null;
}

export async function abrirTurno(datos: {
  sucursal_id: string;
  usuario_id: string;
  nombre: string;
  fondo_inicial: number;
}): Promise<Turno> {
  const id = randomUUID();
  try {
    await pool.execute<ResultSetHeader>(
      `INSERT INTO turnos (id, sucursal_id, usuario_id, nombre, fondo_inicial, estado)
       VALUES (?, ?, ?, ?, ?, 'abierto')`,
      [id, datos.sucursal_id, datos.usuario_id, datos.nombre, datos.fondo_inicial],
    );
  } catch (error) {
    // La tabla solo permite un turno abierto por sucursal (uq_turno_abierto_por_sucursal)
    if ((error as { code?: string }).code === "ER_DUP_ENTRY") {
      throw new AppError(409, "Ya hay una caja abierta en esta sucursal. Ciérrala antes de abrir otra.");
    }
    throw error;
  }

  const turno = await buscarTurnoPorId(id);
  if (!turno) throw new Error("El turno se abrió, pero no pudo recuperarse.");
  return turno;
}

// Totales del turno a partir de las ventas COMPLETADAS y sus pagos.
// En efectivo, `monto` es lo que se aplicó a la venta (lo recibido menos el cambio).
export async function calcularResumen(turno: Turno, db: Consultor = pool): Promise<ResumenTurno> {
  const [ventas] = await db.execute<RowDataPacket[]>(
    `SELECT COUNT(*) AS cantidad, COALESCE(SUM(total), 0) AS total
     FROM ventas WHERE turno_id = ? AND estado = 'completada'`,
    [turno.id],
  );

  const [pagos] = await db.execute<RowDataPacket[]>(
    `SELECT p.metodo, COALESCE(SUM(p.monto), 0) AS total
     FROM pagos p
     INNER JOIN ventas v ON v.id = p.venta_id
     WHERE v.turno_id = ? AND v.estado = 'completada'
     GROUP BY p.metodo`,
    [turno.id],
  );

  const porMetodo = (metodo: string) =>
    Number(pagos.find((p) => p.metodo === metodo)?.total ?? 0);

  const efectivo = porMetodo("efectivo");

  return {
    turno,
    ventas_count: Number(ventas[0]?.cantidad ?? 0),
    total_ventas: redondear(Number(ventas[0]?.total ?? 0)),
    total_efectivo: redondear(efectivo),
    total_tarjeta: redondear(porMetodo("tarjeta")),
    total_transferencia: redondear(porMetodo("transferencia_qr")),
    efectivo_esperado: redondear(turno.fondo_inicial + efectivo),
  };
}

// Cierra el turno y guarda el arqueo en una sola transacción
export async function cerrarTurno(datos: {
  turno_id: string;
  usuario_id: string;
  efectivo_contado: number;
  notas: string | null;
}): Promise<{ cierre: CierreCaja; resumen: ResumenTurno }> {
  const conexion = await pool.getConnection();

  try {
    await conexion.beginTransaction();

    // Bloquea el turno para que dos personas no lo cierren al mismo tiempo
    await conexion.execute(`SELECT id FROM turnos WHERE id = ? FOR UPDATE`, [datos.turno_id]);
    const turno = await buscarTurnoPorId(datos.turno_id, conexion);
    if (!turno) throw new AppError(404, "El turno no fue encontrado.");
    if (turno.estado !== "abierto") throw new AppError(409, "Este turno ya fue cerrado.");

    const resumen = await calcularResumen(turno, conexion);
    const cierreId = randomUUID();

    await conexion.execute<ResultSetHeader>(
      `INSERT INTO cierres_caja (
        id, turno_id, usuario_id, total_efectivo, total_tarjeta, total_transferencia,
        efectivo_esperado, efectivo_contado, notas
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        cierreId,
        turno.id,
        datos.usuario_id,
        resumen.total_efectivo,
        resumen.total_tarjeta,
        resumen.total_transferencia,
        resumen.efectivo_esperado,
        datos.efectivo_contado,
        datos.notas,
      ],
    );

    await conexion.execute(
      `UPDATE turnos SET estado = 'cerrado', cerrado_en = NOW() WHERE id = ?`,
      [turno.id],
    );

    await conexion.commit();

    const cierre = await buscarCierre(cierreId);
    if (!cierre) throw new Error("El cierre se guardó, pero no pudo recuperarse.");
    return { cierre, resumen: { ...resumen, turno: { ...turno, estado: "cerrado", cerrado_en: cierre.cerrado_en } } };
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    conexion.release();
  }
}

// Cierres de caja de una sucursal en un día (sin fecha: hoy)
export async function listarCierres(sucursalId: string, fecha: string | null): Promise<CierreConTurno[]> {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT c.id, c.turno_id, c.usuario_id, uc.nombre AS usuario_nombre,
            c.total_efectivo, c.total_tarjeta, c.total_transferencia, c.total_turno,
            c.efectivo_esperado, c.efectivo_contado, c.diferencia, c.notas, c.cerrado_en,
            t.nombre AS turno_nombre, t.abierto_en, t.fondo_inicial, ua.nombre AS abierto_por
     FROM cierres_caja c
     INNER JOIN turnos t ON t.id = c.turno_id
     INNER JOIN usuarios uc ON uc.id = c.usuario_id
     INNER JOIN usuarios ua ON ua.id = t.usuario_id
     WHERE t.sucursal_id = ? AND DATE(c.cerrado_en) = COALESCE(?, CURDATE())
     ORDER BY c.cerrado_en DESC`,
    [sucursalId, fecha],
  );
  const n = (v: unknown) => Number(v);
  return rows.map((r) => ({
    ...(r as CierreConTurno),
    total_efectivo: n(r.total_efectivo),
    total_tarjeta: n(r.total_tarjeta),
    total_transferencia: n(r.total_transferencia),
    total_turno: n(r.total_turno),
    efectivo_esperado: n(r.efectivo_esperado),
    efectivo_contado: n(r.efectivo_contado),
    diferencia: n(r.diferencia),
    fondo_inicial: n(r.fondo_inicial),
  }));
}

async function buscarCierre(id: string): Promise<CierreCaja | null> {
  const [rows] = await pool.execute<(CierreCaja & RowDataPacket)[]>(
    `SELECT c.id, c.turno_id, c.usuario_id, u.nombre AS usuario_nombre,
            c.total_efectivo, c.total_tarjeta, c.total_transferencia, c.total_turno,
            c.efectivo_esperado, c.efectivo_contado, c.diferencia, c.notas, c.cerrado_en
     FROM cierres_caja c
     INNER JOIN usuarios u ON u.id = c.usuario_id
     WHERE c.id = ?`,
    [id],
  );
  const row = rows[0];
  if (!row) return null;
  const num = (v: unknown) => Number(v);
  return {
    ...row,
    total_efectivo: num(row.total_efectivo),
    total_tarjeta: num(row.total_tarjeta),
    total_transferencia: num(row.total_transferencia),
    total_turno: num(row.total_turno),
    efectivo_esperado: num(row.efectivo_esperado),
    efectivo_contado: num(row.efectivo_contado),
    diferencia: num(row.diferencia),
  } as CierreCaja;
}

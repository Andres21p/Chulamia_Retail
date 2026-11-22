import type { RowDataPacket } from "mysql2";
import { pool } from "../config/database.ts";

export interface Dashboard {
  ventas_del_dia: number;
  tickets: number;
  piezas: number;
  ticket_promedio: number;
  stock_critico: number;
  top_productos: { id: string; nombre: string; sku: string; unidades: number; total: number }[];
  categorias: { id: string; nombre: string; unidades: number; total: number; porcentaje: number }[];
}

const redondear = (n: number) => Math.round(n * 100) / 100;

// Métricas de una sucursal en un día (sin fecha: hoy, según el reloj de MySQL).
// Solo cuentan las ventas completadas. Sin IVA.
export async function obtenerDashboard(sucursalId: string, fecha: string | null): Promise<Dashboard> {
  const filtroVentas = `v.sucursal_id = ? AND v.estado = 'completada' AND DATE(v.creada_en) = COALESCE(?, CURDATE())`;
  const params = [sucursalId, fecha];

  const [[totales], [[piezas]], [[critico]], [top], [categorias]] = await Promise.all([
    pool.execute<RowDataPacket[]>(
      `SELECT COUNT(*) AS tickets, COALESCE(SUM(v.total), 0) AS total FROM ventas v WHERE ${filtroVentas}`,
      params,
    ),
    pool.execute<RowDataPacket[]>(
      `SELECT COALESCE(SUM(vi.cantidad), 0) AS piezas
       FROM venta_items vi INNER JOIN ventas v ON v.id = vi.venta_id
       WHERE ${filtroVentas}`,
      params,
    ),
    pool.execute<RowDataPacket[]>(
      `SELECT COUNT(*) AS n
       FROM productos p
       LEFT JOIN existencias e ON e.producto_id = p.id AND e.sucursal_id = ?
       WHERE p.estado <> 'descontinuado' AND COALESCE(e.cantidad, 0) <= p.stock_minimo`,
      [sucursalId],
    ),
    pool.execute<RowDataPacket[]>(
      `SELECT p.id, p.nombre, p.sku, SUM(vi.cantidad) AS unidades, SUM(vi.total_linea) AS total
       FROM venta_items vi
       INNER JOIN ventas v ON v.id = vi.venta_id
       INNER JOIN productos p ON p.id = vi.producto_id
       WHERE ${filtroVentas}
       GROUP BY p.id, p.nombre, p.sku
       ORDER BY unidades DESC, total DESC
       LIMIT 10`,
      params,
    ),
    pool.execute<RowDataPacket[]>(
      `SELECT c.id, c.nombre, SUM(vi.cantidad) AS unidades, SUM(vi.total_linea) AS total
       FROM venta_items vi
       INNER JOIN ventas v ON v.id = vi.venta_id
       INNER JOIN productos p ON p.id = vi.producto_id
       INNER JOIN categorias c ON c.id = p.categoria_id
       WHERE ${filtroVentas}
       GROUP BY c.id, c.nombre
       ORDER BY total DESC`,
      params,
    ),
  ]);

  const ventas = Number(totales[0]?.total ?? 0);
  const tickets = Number(totales[0]?.tickets ?? 0);
  const totalCategorias = categorias.reduce((s, c) => s + Number(c.total), 0);

  return {
    ventas_del_dia: redondear(ventas),
    tickets,
    piezas: Number(piezas?.piezas ?? 0),
    ticket_promedio: tickets > 0 ? redondear(ventas / tickets) : 0,
    stock_critico: Number(critico?.n ?? 0),
    top_productos: top.map((p) => ({
      id: p.id,
      nombre: p.nombre,
      sku: p.sku,
      unidades: Number(p.unidades),
      total: redondear(Number(p.total)),
    })),
    categorias: categorias.map((c) => ({
      id: c.id,
      nombre: c.nombre,
      unidades: Number(c.unidades),
      total: redondear(Number(c.total)),
      // Participación en el dinero vendido
      porcentaje: totalCategorias > 0 ? Math.round((Number(c.total) / totalCategorias) * 100) : 0,
    })),
  };
}

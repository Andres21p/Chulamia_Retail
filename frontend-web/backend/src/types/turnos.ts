// Horarios del negocio (hora del servidor de base de datos)
export const HORARIOS_TURNO = {
  Matutino: { inicio: "10:00", fin: "16:00" },
  Vespertino: { inicio: "16:00", fin: "21:00" },
} as const;

export type NombreTurno = keyof typeof HORARIOS_TURNO;
export const nombresTurno = Object.keys(HORARIOS_TURNO) as NombreTurno[];

export interface Turno {
  id: string;
  sucursal_id: string;
  sucursal_nombre: string;
  usuario_id: string;
  usuario_nombre: string;
  nombre: string;
  fondo_inicial: number;
  estado: "abierto" | "cerrado";
  abierto_en: string;
  cerrado_en: string | null;
}

// Lo vendido en un turno, calculado a partir de las ventas completadas y sus pagos
export interface ResumenTurno {
  turno: Turno;
  ventas_count: number;
  total_ventas: number;
  total_efectivo: number;
  total_tarjeta: number;
  total_transferencia: number;
  efectivo_esperado: number; // fondo inicial + efectivo cobrado
}

export interface CierreCaja {
  id: string;
  turno_id: string;
  usuario_id: string;
  usuario_nombre: string;
  total_efectivo: number;
  total_tarjeta: number;
  total_transferencia: number;
  total_turno: number;
  efectivo_esperado: number;
  efectivo_contado: number;
  diferencia: number; // contado - esperado (negativo = faltante)
  notas: string | null;
  cerrado_en: string;
}

// Cierre con los datos de su turno (para el historial)
export interface CierreConTurno extends CierreCaja {
  turno_nombre: string;
  abierto_en: string;
  abierto_por: string;
  fondo_inicial: number;
}

// Utilidades de formato y horarios para la caja

// Horarios del negocio. Deben coincidir con HORARIOS_TURNO del backend
// (backend/src/types/turnos.ts), que es quien aplica el cambio automático.
export const HORARIOS_TURNO = {
  Matutino: { inicio: "10:00", fin: "16:00" },
  Vespertino: { inicio: "16:00", fin: "21:00" },
} as const;

export type NombreTurno = keyof typeof HORARIOS_TURNO;
export const NOMBRES_TURNO = Object.keys(HORARIOS_TURNO) as NombreTurno[];

function aMinutos(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

const minutosDe = (fecha: Date) => fecha.getHours() * 60 + fecha.getMinutes();

// ¿Ya pasó la hora de fin del turno Matutino?
export function yaEsVespertino(fecha = new Date()): boolean {
  return minutosDe(fecha) >= aMinutos(HORARIOS_TURNO.Matutino.fin);
}

// Turno sugerido según la hora local (se puede cambiar al abrir la caja)
export function nombreTurnoSugerido(fecha = new Date()): NombreTurno {
  return yaEsVespertino(fecha) ? "Vespertino" : "Matutino";
}

export function horarioTurno(nombre: string): string {
  const h = HORARIOS_TURNO[nombre as NombreTurno];
  return h ? `${h.inicio} a ${h.fin}` : "";
}

// Fecha local de hoy en formato AAAA-MM-DD
export function hoyLocal(): string {
  const d = new Date();
  const dos = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
}

export function dinero(n: number): string {
  return n.toLocaleString("es-MX", { style: "currency", currency: "MXN" });
}

// "AAAA-MM-DD HH:MM:SS" → "HH:MM" (sin conversiones de zona horaria)
export function hora(fechaHora: string | undefined): string {
  return fechaHora ? fechaHora.slice(11, 16) : "";
}

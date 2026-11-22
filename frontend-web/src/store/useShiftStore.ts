// Estado de la caja (turno abierto/cerrado) de la sucursal del usuario
import { create } from "zustand";
import type { CierreCaja, ResumenTurno } from "../types/venta";
import { abrirTurno, cerrarTurno, obtenerTurnoActivo } from "../services/turnoApi";
import { useAuthStore } from "./useAuthStore";
import { yaEsVespertino } from "../components/caja/formato";

type EstadoCaja = "sin_sucursal" | "cargando" | "abierta" | "cerrada" | "error";

interface ShiftState {
  estado: EstadoCaja;
  resumen: ResumenTurno | null; // turno abierto y lo vendido hasta la última consulta
  error: string;
  cargar: () => Promise<void>;
  abrir: (nombre: string, fondoInicial: number) => Promise<void>;
  cerrar: (efectivoContado: number, notas?: string) => Promise<CierreCaja>;
}

function sucursalActual(): string | null {
  return useAuthStore.getState().usuario?.sucursalId ?? null;
}

export const useShiftStore = create<ShiftState>((set, get) => ({
  estado: "cargando",
  resumen: null,
  error: "",

  cargar: async () => {
    const sucursalId = sucursalActual();
    if (!sucursalId) {
      set({ estado: "sin_sucursal", resumen: null, error: "" });
      return;
    }
    set({ estado: "cargando", error: "" });
    try {
      const resumen = await obtenerTurnoActivo(sucursalId);
      set({ estado: resumen ? "abierta" : "cerrada", resumen });
    } catch (err) {
      set({ estado: "error", error: err instanceof Error ? err.message : "No se pudo consultar la caja." });
    }
  },

  abrir: async (nombre, fondoInicial) => {
    const sucursalId = sucursalActual();
    if (!sucursalId) throw new Error("Tu usuario no tiene una sucursal asignada.");
    try {
      const resumen = await abrirTurno({ sucursalId, nombre, fondoInicial });
      set({ estado: "abierta", resumen, error: "" });
    } catch (err) {
      // Si otra persona ya abrió la caja, refrescamos para mostrar ese turno
      await get().cargar();
      throw err;
    }
  },

  cerrar: async (efectivoContado, notas) => {
    const turno = get().resumen?.turno;
    if (!turno) throw new Error("No hay una caja abierta.");
    const { cierre } = await cerrarTurno(turno.id, { efectivoContado, notas });
    set({ estado: "cerrada", resumen: null, error: "" });
    return cierre;
  },
}));

// Al iniciar o cerrar sesión, se recarga o se limpia el estado de la caja
useAuthStore.subscribe((estado, anterior) => {
  if (estado.usuario?.id === anterior.usuario?.id) return;
  if (estado.usuario) void useShiftStore.getState().cargar();
  else useShiftStore.setState({ estado: "cargando", resumen: null, error: "" });
});

// Si la sesión ya estaba iniciada cuando se cargó este módulo
if (useAuthStore.getState().usuario) void useShiftStore.getState().cargar();

// A las 16:00 el servidor pasa la caja Matutina a Vespertino; cada minuto revisamos
// si ya toca, para que el encabezado lo muestre sin recargar la página.
setInterval(() => {
  const { estado, resumen, cargar } = useShiftStore.getState();
  if (estado === "abierta" && resumen?.turno.nombre === "Matutino" && yaEsVespertino()) {
    void cargar();
  }
}, 60_000);

// Al volver a la pestaña se refresca la caja (otra persona pudo abrirla o cerrarla)
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && useAuthStore.getState().usuario) {
    void useShiftStore.getState().cargar();
  }
});

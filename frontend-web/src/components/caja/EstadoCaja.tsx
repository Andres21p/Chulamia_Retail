import { useState } from "react";
import { useShiftStore } from "../../store/useShiftStore";
import AbrirCajaModal from "./AbrirCajaModal";
import CerrarCajaModal from "./CerrarCajaModal";
import { hora, horarioTurno } from "./formato";

// Indicador del encabezado: estado real de la caja con botón para abrir o cerrar
export default function EstadoCaja() {
  const estado = useShiftStore((s) => s.estado);
  const resumen = useShiftStore((s) => s.resumen);
  const error = useShiftStore((s) => s.error);
  const cargar = useShiftStore((s) => s.cargar);
  const [modal, setModal] = useState<"abrir" | "cerrar" | null>(null);

  if (estado === "sin_sucursal") return null;

  const base =
    "flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs text-slate-600";
  const enlace = "font-medium underline hover:text-pink-700";

  let contenido;
  if (estado === "cargando") {
    contenido = (
      <div className={`${base} border-slate-200 bg-white`}>
        <span className="h-2 w-2 animate-pulse rounded-full bg-slate-300" />
        Consultando caja...
      </div>
    );
  } else if (estado === "error") {
    contenido = (
      <div className={`${base} border-rose-200 bg-rose-50`} title={error}>
        <span className="h-2 w-2 rounded-full bg-rose-500" />
        <span>
          Sin conexión con la caja ·{" "}
          <button type="button" onClick={() => void cargar()} className={enlace}>
            Reintentar
          </button>
        </span>
      </div>
    );
  } else if (estado === "abierta" && resumen) {
    const t = resumen.turno;
    contenido = (
      <div
        className={`${base} border-pink-200/70 bg-pink-50/40`}
        title={`Caja abierta a las ${hora(t.abiertoEn)} por ${t.usuarioNombre} · ${t.sucursalNombre}\nTurno ${t.nombre}: ${horarioTurno(t.nombre)}`}
      >
        <span className="h-2 w-2 rounded-full bg-emerald-500" />
        <span>
          {t.nombre} {hora(t.abiertoEn)} ·{" "}
          <button type="button" onClick={() => setModal("cerrar")} className={enlace}>
            Cerrar caja
          </button>
        </span>
      </div>
    );
  } else {
    contenido = (
      <div className={`${base} border-slate-200 bg-slate-50`}>
        <span className="h-2 w-2 rounded-full bg-slate-400" />
        <span>
          Caja cerrada ·{" "}
          <button type="button" onClick={() => setModal("abrir")} className={enlace}>
            Abrir caja
          </button>
        </span>
      </div>
    );
  }

  return (
    <>
      {contenido}
      {modal === "abrir" && <AbrirCajaModal onCerrar={() => setModal(null)} />}
      {modal === "cerrar" && <CerrarCajaModal onCerrar={() => setModal(null)} />}
    </>
  );
}

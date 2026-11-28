import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { CheckCircle2, Loader2, Lock, X } from "lucide-react";
import { useShiftStore } from "../../store/useShiftStore";
import { obtenerResumenTurno } from "../../services/turnoApi";
import type { CierreCaja, ResumenTurno } from "../../types/venta";
import { dinero, hora } from "./formato";

type Props = { onCerrar: () => void };

function Fila({ etiqueta, valor, fuerte = false }: { etiqueta: string; valor: ReactNode; fuerte?: boolean }) {
  return (
    <div className={`flex justify-between py-1 ${fuerte ? "font-bold text-slate-900" : "text-slate-600"}`}>
      <span>{etiqueta}</span>
      <span>{valor}</span>
    </div>
  );
}

// Texto y color según la diferencia entre lo contado y lo esperado
function Diferencia({ valor }: { valor: number }) {
  const centavos = Math.round(valor * 100);
  if (centavos === 0) {
    return <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">Cuadra exacto</span>;
  }
  return centavos > 0 ? (
    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-700">Sobran {dinero(valor)}</span>
  ) : (
    <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-700">Faltan {dinero(-valor)}</span>
  );
}

export default function CerrarCajaModal({ onCerrar }: Props) {
  const resumenGuardado = useShiftStore((s) => s.resumen);
  const cerrar = useShiftStore((s) => s.cerrar);

  const [resumen, setResumen] = useState<ResumenTurno | null>(resumenGuardado);
  const [contado, setContado] = useState("");
  const [notas, setNotas] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [cierre, setCierre] = useState<CierreCaja | null>(null);

  // Totales frescos al abrir la ventana (pudo haber ventas desde la última consulta)
  const turnoId = resumenGuardado?.turno.id;
  useEffect(() => {
    if (!turnoId) return;
    let vigente = true;
    obtenerResumenTurno(turnoId)
      .then((r) => {
        if (vigente) setResumen(r);
      })
      .catch(() => {
        // Se usan los totales que ya teníamos; el servidor recalcula al cerrar
      });
    return () => {
      vigente = false;
    };
  }, [turnoId]);

  const efectivoContado = Number(contado);
  const contadoValido = contado.trim() !== "" && Number.isFinite(efectivoContado) && efectivoContado >= 0;
  const diferencia = resumen && contadoValido ? efectivoContado - resumen.efectivoEsperado : null;

  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!contadoValido) {
      setError("Escribe cuánto efectivo hay en la caja.");
      return;
    }
    setEnviando(true);
    setError("");
    try {
      setCierre(await cerrar(efectivoContado, notas));
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cerrar la caja.");
    } finally {
      setEnviando(false);
    }
  };

  const encabezado = (titulo: string) => (
    <div className="mb-1 flex items-center justify-between">
      <h2 className="font-serif text-xl font-bold text-[#3B2936]">{titulo}</h2>
      <button
        type="button"
        onClick={onCerrar}
        disabled={enviando}
        aria-label="Cerrar"
        className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
      >
        <X className="h-5 w-5" />
      </button>
    </div>
  );

  // ---------- Resultado del cierre (cifras confirmadas por el servidor) ----------
  if (cierre) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
        <div className="max-h-[90vh] w-full max-w-sm overflow-y-auto rounded-2xl bg-white p-4 shadow-xl sm:p-6">
          {encabezado("Caja cerrada")}
          <div className="my-4 flex flex-col items-center gap-2 text-center">
            <CheckCircle2 className="h-10 w-10 text-emerald-500" />
            <p className="text-xs text-slate-500">
              Cerrada por {cierre.usuarioNombre} a las {hora(cierre.cerradoEn)}
            </p>
          </div>
          <div className="space-y-0.5 border-y border-slate-100 py-3 text-sm">
            <Fila etiqueta="Efectivo" valor={dinero(cierre.totalEfectivo)} />
            <Fila etiqueta="Tarjeta" valor={dinero(cierre.totalTarjeta)} />
            <Fila etiqueta="Transferencia / QR" valor={dinero(cierre.totalTransferencia)} />
            <Fila etiqueta="Total vendido" valor={dinero(cierre.totalTurno)} fuerte />
          </div>
          <div className="space-y-0.5 py-3 text-sm">
            <Fila etiqueta="Efectivo esperado" valor={dinero(cierre.efectivoEsperado)} />
            <Fila etiqueta="Efectivo contado" valor={dinero(cierre.efectivoContado)} />
            <Fila etiqueta="Diferencia" valor={<Diferencia valor={cierre.diferencia} />} fuerte />
          </div>
          <button
            type="button"
            onClick={onCerrar}
            className="w-full rounded-xl bg-[#B82B6E] py-2.5 text-sm font-semibold text-white hover:bg-[#9d245d]"
          >
            Listo
          </button>
        </div>
      </div>
    );
  }

  // ---------- Arqueo ----------
  const t = resumen?.turno;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-4 shadow-xl sm:p-6">
        {encabezado("Cerrar caja · arqueo")}
        {t && (
          <p className="mb-4 text-xs text-slate-500">
            Turno {t.nombre} · abierto por {t.usuarioNombre} a las {hora(t.abiertoEn)} · {t.sucursalNombre}
          </p>
        )}

        {error && (
          <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        {!resumen ? (
          <p className="py-6 text-center text-sm text-slate-500">No hay una caja abierta.</p>
        ) : (
          <form onSubmit={enviar} className="space-y-4">
            <div className="rounded-xl bg-slate-50 p-4 text-sm">
              <p className="mb-1 text-xs font-bold uppercase tracking-wide text-slate-500">
                Ventas del turno ({resumen.ventasCount})
              </p>
              <Fila etiqueta="Efectivo" valor={dinero(resumen.totalEfectivo)} />
              <Fila etiqueta="Tarjeta" valor={dinero(resumen.totalTarjeta)} />
              <Fila etiqueta="Transferencia / QR" valor={dinero(resumen.totalTransferencia)} />
              <Fila etiqueta="Total vendido" valor={dinero(resumen.totalVentas)} fuerte />
            </div>

            <div className="rounded-xl border border-slate-200 p-4 text-sm">
              <Fila etiqueta="Fondo inicial" valor={dinero(resumen.turno.fondoInicial)} />
              <Fila etiqueta="+ Efectivo cobrado" valor={dinero(resumen.totalEfectivo)} />
              <Fila etiqueta="= Efectivo esperado en caja" valor={dinero(resumen.efectivoEsperado)} fuerte />
            </div>

            <div>
              <label htmlFor="efectivo-contado" className="mb-1 block text-xs font-semibold text-slate-700">
                Efectivo contado en caja *
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-slate-400">$</span>
                <input
                  id="efectivo-contado"
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  autoFocus
                  value={contado}
                  onChange={(e) => setContado(e.target.value)}
                  placeholder="0.00"
                  className="w-full rounded-xl border border-slate-300 py-2 pl-7 pr-3 text-sm focus:border-[#B82B6E] focus:outline-none"
                />
              </div>
              {diferencia !== null && (
                <div className="mt-2 flex items-center justify-between text-sm">
                  <span className="text-slate-500">Diferencia</span>
                  <Diferencia valor={diferencia} />
                </div>
              )}
            </div>

            <div>
              <label htmlFor="notas-cierre" className="mb-1 block text-xs font-semibold text-slate-700">
                Notas {diferencia !== null && Math.round(diferencia * 100) !== 0 && (
                  <span className="font-normal text-amber-700">(explica la diferencia)</span>
                )}
              </label>
              <textarea
                id="notas-cierre"
                rows={2}
                maxLength={500}
                value={notas}
                onChange={(e) => setNotas(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#B82B6E] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={enviando}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#B82B6E] py-2.5 text-sm font-semibold text-white hover:bg-[#9d245d] disabled:opacity-60"
            >
              {enviando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
              {enviando ? "Cerrando..." : "Cerrar caja"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

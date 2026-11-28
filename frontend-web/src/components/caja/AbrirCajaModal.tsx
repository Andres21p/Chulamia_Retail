import { useState, type FormEvent } from "react";
import { Loader2, Unlock, X } from "lucide-react";
import { useShiftStore } from "../../store/useShiftStore";
import { useUsuario } from "../../store/useAuthStore";
import {
  NOMBRES_TURNO,
  horarioTurno,
  nombreTurnoSugerido,
  yaEsVespertino,
  type NombreTurno,
} from "./formato";

type Props = { onCerrar: () => void };

export default function AbrirCajaModal({ onCerrar }: Props) {
  const abrir = useShiftStore((s) => s.abrir);
  const usuario = useUsuario();

  const [esVespertino] = useState(() => yaEsVespertino());
  const [nombre, setNombre] = useState<NombreTurno>(() => nombreTurnoSugerido());
  const [fondo, setFondo] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fondoInicial = Number(fondo);
    if (fondo.trim() === "" || !Number.isFinite(fondoInicial) || fondoInicial < 0) {
      setError("Escribe el fondo inicial (puede ser 0).");
      return;
    }
    setEnviando(true);
    setError("");
    try {
      await abrir(nombre, fondoInicial);
      onCerrar();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo abrir la caja.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-sm overflow-y-auto rounded-2xl bg-white p-4 shadow-xl sm:p-6">
        <div className="mb-1 flex items-center justify-between">
          <h2 className="font-serif text-xl font-bold text-[#3B2936]">Abrir caja</h2>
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
        <p className="mb-4 text-xs text-slate-500">{usuario?.sucursalNombre}</p>

        {error && (
          <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={enviar} className="space-y-4">
          <fieldset>
            <legend className="mb-1 block text-xs font-semibold text-slate-700">Turno</legend>
            <div className="grid grid-cols-2 gap-2">
              {NOMBRES_TURNO.map((t) => {
                const elegido = nombre === t;
                // Después de las 16:00 la caja Matutina pasaría sola a Vespertino
                const vencido = t === "Matutino" && esVespertino;
                return (
                  <label
                    key={t}
                    className={`cursor-pointer rounded-xl border px-3 py-2.5 text-center transition ${
                      elegido
                        ? "border-[#B82B6E] bg-pink-50 ring-1 ring-[#B82B6E]"
                        : "border-slate-200 hover:bg-slate-50"
                    } ${vencido ? "cursor-not-allowed opacity-50" : ""}`}
                  >
                    <input
                      type="radio"
                      name="turno"
                      value={t}
                      checked={elegido}
                      disabled={vencido}
                      onChange={() => setNombre(t)}
                      className="sr-only"
                    />
                    <span className="block text-sm font-semibold text-slate-800">{t}</span>
                    <span className="block text-[11px] text-slate-500">{horarioTurno(t)}</span>
                  </label>
                );
              })}
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              {esVespertino
                ? "Ya pasaron las 16:00: solo se puede abrir el turno Vespertino."
                : "Si la caja Matutina sigue abierta a las 16:00, pasa sola a Vespertino."}
            </p>
          </fieldset>

          <div>
            <label htmlFor="turno-fondo" className="mb-1 block text-xs font-semibold text-slate-700">
              Fondo inicial en efectivo *
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-slate-400">$</span>
              <input
                id="turno-fondo"
                type="number"
                min="0"
                step="0.01"
                required
                autoFocus
                value={fondo}
                onChange={(e) => setFondo(e.target.value)}
                placeholder="0.00"
                className="w-full rounded-xl border border-slate-300 py-2 pl-7 pr-3 text-sm focus:border-[#B82B6E] focus:outline-none"
              />
            </div>
            <p className="mt-1 text-[11px] text-slate-400">El cambio con el que empieza la caja.</p>
          </div>

          <button
            type="submit"
            disabled={enviando}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#B82B6E] py-2.5 text-sm font-semibold text-white hover:bg-[#9d245d] disabled:opacity-60"
          >
            {enviando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Unlock className="h-4 w-4" />}
            {enviando ? "Abriendo..." : "Abrir caja"}
          </button>
        </form>
      </div>
    </div>
  );
}

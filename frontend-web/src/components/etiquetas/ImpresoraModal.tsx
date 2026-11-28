import { useState, type FormEvent } from "react";
import { Loader2, X } from "lucide-react";
import type {
  Impresora,
  ImpresoraFormInput,
  TipoConexionImpresora,
} from "../../types/etiqueta";
import {
  actualizarImpresora,
  crearImpresora,
  type SucursalResumen,
} from "../../services/etiquetaApi";

// La página monta este modal solo cuando está abierto,
// así el formulario se reinicia en cada apertura.
type Props = {
  impresora: Impresora | null; // null = nueva
  sucursalIdInicial: string;
  sucursales: SucursalResumen[];
  onCerrar: () => void;
  onGuardado: () => Promise<void> | void;
};

const CONEXIONES: { valor: TipoConexionImpresora; etiqueta: string }[] = [
  { valor: "usb", etiqueta: "USB" },
  { valor: "red", etiqueta: "Red (Wi-Fi / Ethernet)" },
  { valor: "bluetooth", etiqueta: "Bluetooth" },
];

const DPI_COMUNES = [203, 300, 600];

export default function ImpresoraModal({
  impresora,
  sucursalIdInicial,
  sucursales,
  onCerrar,
  onGuardado,
}: Props) {
  const [form, setForm] = useState<ImpresoraFormInput>(() =>
    impresora
      ? {
          sucursalId: impresora.sucursalId,
          nombre: impresora.nombre,
          conexion: impresora.conexion,
          dpi: impresora.dpi,
          activa: impresora.activa,
        }
      : {
          sucursalId: sucursalIdInicial,
          nombre: "",
          conexion: "usb",
          dpi: 203,
          activa: true,
        }
  );
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const guardar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setGuardando(true);
    setError("");
    try {
      if (impresora) {
        await actualizarImpresora(impresora.id, form);
      } else {
        await crearImpresora(form);
      }
      await onGuardado();
      onCerrar();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al guardar la impresora.");
    } finally {
      setGuardando(false);
    }
  };

  const claseCampo =
    "w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#B82B6E] focus:outline-none";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-4 shadow-xl sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-serif text-xl font-bold text-[#3B2936]">
            {impresora ? "Cambiar impresora" : "Agregar impresora"}
          </h2>
          <button
            type="button"
            onClick={onCerrar}
            disabled={guardando}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={guardar} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Marca y modelo *
            </label>
            <input
              type="text"
              required
              maxLength={80}
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              placeholder="Ej. Zebra ZD421 (Mostrador)"
              className={claseCampo}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Sucursal *
            </label>
            <select
              required
              value={form.sucursalId}
              onChange={(e) => setForm({ ...form, sucursalId: e.target.value })}
              className={claseCampo}
            >
              {sucursales.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nombre}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Conexión *
              </label>
              <select
                value={form.conexion}
                onChange={(e) =>
                  setForm({ ...form, conexion: e.target.value as TipoConexionImpresora })
                }
                className={claseCampo}
              >
                {CONEXIONES.map((c) => (
                  <option key={c.valor} value={c.valor}>
                    {c.etiqueta}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Resolución (dpi) *
              </label>
              <input
                type="number"
                required
                min={100}
                max={1200}
                step={1}
                list="dpi-comunes"
                value={form.dpi}
                onChange={(e) => setForm({ ...form, dpi: Number(e.target.value) })}
                className={claseCampo}
              />
              <datalist id="dpi-comunes">
                {DPI_COMUNES.map((d) => (
                  <option key={d} value={d} />
                ))}
              </datalist>
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={form.activa}
              onChange={(e) => setForm({ ...form, activa: e.target.checked })}
              className="h-4 w-4 accent-[#B82B6E]"
            />
            Activa (disponible para imprimir)
          </label>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onCerrar}
              disabled={guardando}
              className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardando}
              className="inline-flex items-center gap-2 rounded-xl bg-[#B82B6E] px-5 py-2 text-sm font-semibold text-white hover:bg-[#9d245d] disabled:opacity-50"
            >
              {guardando && <Loader2 className="h-4 w-4 animate-spin" />}
              {guardando ? "Guardando..." : "Guardar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

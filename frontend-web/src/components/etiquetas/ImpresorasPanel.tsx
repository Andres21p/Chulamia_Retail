import { useCallback, useEffect, useState } from "react";
import { Bluetooth, Network, Pencil, Plus, Printer, Usb } from "lucide-react";
import type { Impresora, TipoConexionImpresora } from "../../types/etiqueta";
import {
  actualizarImpresora,
  obtenerImpresoras,
  obtenerSucursales,
  type SucursalResumen,
} from "../../services/etiquetaApi";
import ImpresoraModal from "./ImpresoraModal";

const ICONO_CONEXION: Record<TipoConexionImpresora, typeof Usb> = {
  usb: Usb,
  red: Network,
  bluetooth: Bluetooth,
};

const NOMBRE_CONEXION: Record<TipoConexionImpresora, string> = {
  usb: "USB",
  red: "Red",
  bluetooth: "Bluetooth",
};

function pedirDatos(): Promise<[SucursalResumen[], Impresora[]]> {
  return Promise.all([obtenerSucursales(), obtenerImpresoras()]);
}

type EstadoModal =
  | { abierto: false }
  | { abierto: true; impresora: Impresora | null; sucursalId: string };

export default function ImpresorasPanel() {
  const [sucursales, setSucursales] = useState<SucursalResumen[]>([]);
  const [impresoras, setImpresoras] = useState<Impresora[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [cambiandoId, setCambiandoId] = useState<string | null>(null);
  const [modal, setModal] = useState<EstadoModal>({ abierto: false });

  const aplicarResultado = useCallback(
    (resultado: PromiseSettledResult<[SucursalResumen[], Impresora[]]>) => {
      if (resultado.status === "fulfilled") {
        setSucursales(resultado.value[0]);
        setImpresoras(resultado.value[1]);
        setError("");
      } else {
        const err = resultado.reason;
        setError(err instanceof Error ? err.message : "No se pudieron cargar las impresoras.");
      }
      setCargando(false);
    },
    []
  );

  // Recarga después de guardar o activar/desactivar
  const cargar = useCallback(async () => {
    const [resultado] = await Promise.allSettled([pedirDatos()]);
    aplicarResultado(resultado);
  }, [aplicarResultado]);

  // Carga inicial: el estado solo se actualiza cuando llega la respuesta
  useEffect(() => {
    let vigente = true;
    void Promise.allSettled([pedirDatos()]).then(([resultado]) => {
      if (vigente) aplicarResultado(resultado);
    });
    return () => {
      vigente = false;
    };
  }, [aplicarResultado]);

  const alternarActiva = async (impresora: Impresora) => {
    setCambiandoId(impresora.id);
    try {
      await actualizarImpresora(impresora.id, {
        sucursalId: impresora.sucursalId,
        nombre: impresora.nombre,
        conexion: impresora.conexion,
        dpi: impresora.dpi,
        activa: !impresora.activa,
      });
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo actualizar la impresora.");
    } finally {
      setCambiandoId(null);
    }
  };

  return (
    <section className="motion-enter motion-delay-1 min-w-0 rounded-2xl border border-pink-100/70 bg-white p-4 shadow-2xs sm:p-6">
      <div className="mb-5 flex items-center gap-3">
        <div className="rounded-xl bg-pink-50 p-2.5">
          <Printer className="h-5 w-5 text-[#B82B6E]" />
        </div>
        <div>
          <h2 className="font-serif text-xl font-bold text-[#3B2936]">
            Impresoras de etiquetas
          </h2>
          <p className="text-xs text-slate-500">
            Cambia el modelo, la conexión o la resolución de la impresora de cada sucursal.
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
          {error}
        </div>
      )}

      {cargando ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2" role="status" aria-label="Cargando impresoras">
          {[0, 1].map((i) => (
            <div key={i} className="rounded-xl border border-slate-200 p-4">
              <div className="mb-3 flex items-center justify-between">
                <div className="skeleton h-4 w-32 rounded" />
                <div className="skeleton h-7 w-20 rounded-lg" />
              </div>
              {[0].map((j) => (
                <div key={j} className="mb-2 flex items-center gap-3 rounded-lg border border-slate-200 px-3 py-2.5">
                  <div className="skeleton h-4 w-4 rounded" />
                  <div className="flex-1">
                    <div className="skeleton h-4 w-2/3 rounded" />
                    <div className="skeleton mt-2 h-3 w-1/3 rounded" />
                  </div>
                  <div className="skeleton h-6 w-16 rounded-full" />
                  <div className="skeleton h-7 w-7 rounded-lg" />
                </div>
              ))}
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {sucursales.map((sucursal) => {
            const deSucursal = impresoras.filter((i) => i.sucursalId === sucursal.id);

            return (
              <div key={sucursal.id} className="rounded-xl border border-slate-200 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-800">{sucursal.nombre}</h3>
                  <button
                    type="button"
                    onClick={() =>
                      setModal({ abierto: true, impresora: null, sucursalId: sucursal.id })
                    }
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-[#B82B6E] hover:bg-pink-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Agregar
                  </button>
                </div>

                {deSucursal.length === 0 ? (
                  <p className="rounded-lg bg-slate-50 py-4 text-center text-xs text-slate-500">
                    Sin impresoras registradas.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {deSucursal.map((impresora) => {
                      const Icono = ICONO_CONEXION[impresora.conexion];
                      return (
                        <li
                          key={impresora.id}
                          className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 ${
                            impresora.activa
                              ? "border-slate-200 bg-white"
                              : "border-dashed border-slate-200 bg-slate-50"
                          }`}
                        >
                          <Icono
                            className={`h-4 w-4 shrink-0 ${
                              impresora.activa ? "text-slate-500" : "text-slate-300"
                            }`}
                          />
                          <div className="min-w-0 flex-1">
                            <p
                              className={`truncate text-sm font-medium ${
                                impresora.activa ? "text-slate-800" : "text-slate-400"
                              }`}
                            >
                              {impresora.nombre}
                            </p>
                            <p className="text-xs text-slate-400">
                              {NOMBRE_CONEXION[impresora.conexion]} · {impresora.dpi} dpi
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => void alternarActiva(impresora)}
                            disabled={cambiandoId === impresora.id}
                            title={impresora.activa ? "Desactivar" : "Activar"}
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold disabled:opacity-50 ${
                              impresora.activa
                                ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                            }`}
                          >
                            {impresora.activa ? "Activa" : "Inactiva"}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setModal({
                                abierto: true,
                                impresora,
                                sucursalId: impresora.sucursalId,
                              })
                            }
                            title="Cambiar impresora"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#B82B6E]"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      )}

      {modal.abierto && (
        <ImpresoraModal
          impresora={modal.impresora}
          sucursalIdInicial={modal.sucursalId}
          sucursales={sucursales}
          onCerrar={() => setModal({ abierto: false })}
          onGuardado={cargar}
        />
      )}
    </section>
  );
}

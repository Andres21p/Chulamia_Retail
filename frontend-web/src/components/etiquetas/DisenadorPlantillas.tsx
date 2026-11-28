import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Copy, LayoutTemplate, Loader2, Plus, RotateCw, Save, Trash2 } from "lucide-react";
import type {
  CrearPlantillaEtiquetaDTO,
  ElementoEtiqueta,
  PlantillaEtiqueta,
  RotacionElemento,
  SimbologiaCodigo,
  TipoElementoEtiqueta,
} from "../../types/etiqueta";
import {
  actualizarPlantilla,
  crearPlantilla,
  obtenerPlantillas,
} from "../../services/etiquetaApi";
import VistaPreviaEtiqueta, { type DatosMuestra } from "./VistaPreviaEtiqueta";

const NOMBRE_TIPO: Record<TipoElementoEtiqueta, string> = {
  nombre_producto: "Nombre del producto",
  codigo_barras: "Código de barras",
  precio: "Precio",
  sku: "SKU",
  texto: "Texto fijo",
  imagen_logo: "Logo",
  rectangulo: "Recuadro",
};

const TIPOS_CON_TEXTO: TipoElementoEtiqueta[] = ["nombre_producto", "precio", "sku", "texto"];
const SIMBOLOGIAS: SimbologiaCodigo[] = ["Code 128", "EAN-13", "EAN-8", "UPC-A", "QR Code"];
const ROTACIONES: RotacionElemento[] = [0, 90, 180, 270];

// Límites iguales a los que valida el backend
const MEDIDA_MIN = 10;
const MEDIDA_MAX = 200;

const PLANTILLA_VACIA: CrearPlantillaEtiquetaDTO = {
  nombre: "Nueva plantilla",
  tipoRollo: "Térmico Directo 25x50mm",
  anchoMm: 25,
  altoMm: 50,
  margenMm: 1,
  simbologia: "Code 128",
  orientacion: "vertical",
  perfilTermico: "Estándar 203 dpi",
  elementos: [],
};

function aBorrador(p: PlantillaEtiqueta): CrearPlantillaEtiquetaDTO {
  return {
    nombre: p.nombre,
    tipoRollo: p.tipoRollo,
    anchoMm: p.anchoMm,
    altoMm: p.altoMm,
    margenMm: p.margenMm,
    simbologia: p.simbologia,
    orientacion: p.orientacion,
    perfilTermico: p.perfilTermico ?? "",
    elementos: p.elementos.map((e) => ({ ...e })),
  };
}

function elementoNuevo(tipo: TipoElementoEtiqueta, ancho: number, alto: number, margen: number): ElementoEtiqueta {
  const base = {
    id: `${tipo}-${Date.now().toString(36)}`,
    tipo,
    xMm: margen,
    yMm: margen,
    rotacion: 0 as RotacionElemento,
  };
  const anchoUtil = Math.max(1, ancho - margen * 2);
  switch (tipo) {
    case "codigo_barras":
      return { ...base, anchoMm: Math.min(anchoUtil, 30), altoMm: Math.min(alto / 2, 10), tamanioFuente: 8, mostrarTextoCodigo: true };
    case "rectangulo":
    case "imagen_logo":
      return { ...base, anchoMm: Math.min(anchoUtil, 8), altoMm: Math.min(alto / 3, 8) };
    default:
      return {
        ...base,
        anchoMm: anchoUtil,
        altoMm: 4,
        tamanioFuente: tipo === "precio" ? 14 : 8,
        negrita: tipo === "precio",
        alineacion: "izquierda",
        contenido: tipo === "texto" ? "Texto" : undefined,
      };
  }
}

const claseCampo =
  "w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-[#B82B6E] focus:outline-none";

function Campo({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-slate-600">{etiqueta}</span>
      {children}
    </label>
  );
}

function CampoSkeleton() {
  return (
    <div>
      <div className="skeleton h-3 w-24 rounded" />
      <div className="skeleton mt-1 h-9 w-full rounded-lg" />
    </div>
  );
}

function CampoNumero({
  etiqueta,
  valor,
  onCambio,
  min,
  max,
  paso = 0.5,
}: {
  etiqueta: string;
  valor: number;
  onCambio: (v: number) => void;
  min?: number;
  max?: number;
  paso?: number;
}) {
  return (
    <Campo etiqueta={etiqueta}>
      <input
        type="number"
        value={Number.isFinite(valor) ? valor : ""}
        min={min}
        max={max}
        step={paso}
        onChange={(e) => onCambio(e.target.value === "" ? 0 : Number(e.target.value))}
        className={claseCampo}
      />
    </Campo>
  );
}

function pedirPlantillas() {
  return obtenerPlantillas();
}

export default function DisenadorPlantillas() {
  const [plantillas, setPlantillas] = useState<PlantillaEtiqueta[]>([]);
  const [seleccionId, setSeleccionId] = useState<string | null>(null); // null = nueva sin guardar
  const [borrador, setBorrador] = useState<CrearPlantillaEtiquetaDTO>(PLANTILLA_VACIA);
  const [elementoSel, setElementoSel] = useState<string | null>(null);
  const [hayCambios, setHayCambios] = useState(false);
  const [tipoNuevo, setTipoNuevo] = useState<TipoElementoEtiqueta>("texto");
  const [datos, setDatos] = useState<DatosMuestra>({
    nombre: "Rubor Polvo Cloud",
    sku: "12421",
    codigo: "12421",
    precio: 95,
  });
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");

  const abrirPlantilla = useCallback((p: PlantillaEtiqueta | null) => {
    setSeleccionId(p?.id ?? null);
    setBorrador(p ? aBorrador(p) : { ...PLANTILLA_VACIA });
    setElementoSel(null);
    setHayCambios(false);
    setError("");
  }, []);

  // Carga inicial: el estado solo se actualiza cuando llega la respuesta
  useEffect(() => {
    let vigente = true;
    void pedirPlantillas()
      .then((lista) => {
        if (!vigente) return;
        setPlantillas(lista);
        abrirPlantilla(lista[0] ?? null);
      })
      .catch((err: unknown) => {
        if (vigente) setError(err instanceof Error ? err.message : "No se pudieron cargar las plantillas.");
      })
      .finally(() => {
        if (vigente) setCargando(false);
      });
    return () => {
      vigente = false;
    };
  }, [abrirPlantilla]);

  // ---------- Edición ----------

  const cambiar = (cambios: Partial<CrearPlantillaEtiquetaDTO>) => {
    setBorrador((b) => ({ ...b, ...cambios }));
    setHayCambios(true);
    setAviso("");
  };

  const cambiarMedidas = (ancho: number, alto: number) => {
    cambiar({
      anchoMm: ancho,
      altoMm: alto,
      orientacion: alto > ancho ? "vertical" : "apaisada",
    });
  };

  const actualizarElemento = (id: string, cambios: Partial<ElementoEtiqueta>) => {
    setBorrador((b) => ({
      ...b,
      elementos: b.elementos.map((e) => (e.id === id ? { ...e, ...cambios } : e)),
    }));
    setHayCambios(true);
    setAviso("");
  };

  const agregarElemento = () => {
    const nuevo = elementoNuevo(tipoNuevo, borrador.anchoMm, borrador.altoMm, borrador.margenMm);
    cambiar({ elementos: [...borrador.elementos, nuevo] });
    setElementoSel(nuevo.id);
  };

  const eliminarElemento = (id: string) => {
    cambiar({ elementos: borrador.elementos.filter((e) => e.id !== id) });
    setElementoSel(null);
  };

  const girarEtiqueta = () => {
    // Intercambia ancho y alto (las posiciones quedan igual; se acomodan arrastrando)
    cambiarMedidas(borrador.altoMm, borrador.anchoMm);
  };

  const confirmarDescartar = () =>
    !hayCambios || window.confirm("Hay cambios sin guardar en la plantilla. ¿Descartarlos?");

  const seleccionarPlantilla = (id: string) => {
    if (!confirmarDescartar()) return;
    abrirPlantilla(plantillas.find((p) => p.id === id) ?? null);
  };

  const duplicar = () => {
    if (!confirmarDescartar()) return;
    setSeleccionId(null);
    setBorrador((b) => ({
      ...b,
      nombre: `Copia de ${b.nombre}`.slice(0, 80),
      elementos: b.elementos.map((e) => ({ ...e })),
    }));
    setElementoSel(null);
    setHayCambios(true);
    setAviso("Copia creada. Cámbiale el nombre y guárdala.");
  };

  // ---------- Guardar ----------

  const guardar = async () => {
    if (!borrador.nombre.trim() || !borrador.tipoRollo.trim()) {
      setError("El nombre y el tipo de rollo son obligatorios.");
      return;
    }
    if (
      borrador.anchoMm < MEDIDA_MIN || borrador.anchoMm > MEDIDA_MAX ||
      borrador.altoMm < MEDIDA_MIN || borrador.altoMm > MEDIDA_MAX
    ) {
      setError(`El ancho y el alto deben estar entre ${MEDIDA_MIN} y ${MEDIDA_MAX} mm.`);
      return;
    }

    // Ningún elemento puede empezar fuera de la etiqueta
    const datosGuardar: CrearPlantillaEtiquetaDTO = {
      ...borrador,
      elementos: borrador.elementos.map((e) => ({
        ...e,
        xMm: Math.min(Math.max(0, e.xMm), borrador.anchoMm),
        yMm: Math.min(Math.max(0, e.yMm), borrador.altoMm),
      })),
    };

    setGuardando(true);
    setError("");
    try {
      const guardada = seleccionId
        ? await actualizarPlantilla(seleccionId, datosGuardar)
        : await crearPlantilla(datosGuardar); // el creador lo pone el backend desde la sesión

      const lista = await obtenerPlantillas();
      setPlantillas(lista);
      abrirPlantilla(lista.find((p) => p.id === guardada.id) ?? guardada);
      setAviso("Plantilla guardada.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar la plantilla.");
    } finally {
      setGuardando(false);
    }
  };

  const elemento = borrador.elementos.find((e) => e.id === elementoSel) ?? null;
  const escala = Math.min(12, 440 / borrador.altoMm, 420 / borrador.anchoMm);

  return (
    <section className="motion-enter min-w-0 rounded-2xl border border-pink-100/70 bg-white p-4 shadow-2xs sm:p-6">
      {/* Encabezado */}
      <div className="mb-5 flex min-w-0 flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <div className="rounded-xl bg-pink-50 p-2.5">
            <LayoutTemplate className="h-5 w-5 text-[#B82B6E]" />
          </div>
          <div>
            <h2 className="font-serif text-xl font-bold text-[#3B2936]">Diseñador de plantillas</h2>
            <p className="text-xs text-slate-500">
              Ajusta las medidas de la etiqueta y arrastra cada dato a su lugar.
            </p>
          </div>
        </div>

        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <select
            value={seleccionId ?? ""}
            onChange={(e) => seleccionarPlantilla(e.target.value)}
            disabled={cargando}
            className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#B82B6E] focus:outline-none sm:flex-none"
          >
            {seleccionId === null && <option value="">{borrador.nombre} (sin guardar)</option>}
            {plantillas.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={duplicar}
            disabled={cargando}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Copy className="h-4 w-4 text-slate-500" />
            Duplicar
          </button>
          <button
            type="button"
            onClick={() => void guardar()}
            disabled={guardando || cargando || !hayCambios}
            className="inline-flex items-center gap-2 rounded-xl bg-[#B82B6E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#9d245d] disabled:opacity-50"
          >
            {guardando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Guardar
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
          {error}
        </div>
      )}
      {aviso && !error && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {aviso}
        </div>
      )}

      {cargando ? (
        <div
          className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px]"
          role="status"
          aria-label="Cargando plantillas"
        >
          <div className="label-preview-parallax flex min-w-0 flex-col items-center gap-4 rounded-xl bg-slate-100/70 p-3 sm:p-6">
            <div className="skeleton h-4 w-40 rounded" />
            <div
              className="skeleton max-w-full rounded-md"
              style={{
                width: `${borrador.anchoMm * escala}px`,
                aspectRatio: `${borrador.anchoMm} / ${borrador.altoMm}`,
              }}
            />
            <div className="skeleton h-3 w-48 max-w-full rounded" />
            <div className="w-full max-w-md rounded-xl bg-white p-4">
              <div className="skeleton mb-2 h-3 w-28 rounded" />
              <div className="skeleton h-3 w-40 rounded" />
              <div className="skeleton mt-1 h-9 w-full rounded-lg" />
              <div className="mt-3 grid grid-cols-2 gap-3">
                {[0, 1].map((i) => (
                  <div key={i}>
                    <div className="skeleton h-3 w-24 rounded" />
                    <div className="skeleton mt-1 h-9 rounded-lg" />
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="min-w-0 space-y-5">
            <div className="space-y-3 rounded-xl border border-slate-200 p-4">
              <div className="skeleton h-3 w-20 rounded" />
              <CampoSkeleton />
              <CampoSkeleton />
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <CampoSkeleton />
                <CampoSkeleton />
                <CampoSkeleton />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <CampoSkeleton />
                <CampoSkeleton />
              </div>
              <div className="skeleton h-4 w-32 rounded" />
            </div>
            <div className="space-y-3 rounded-xl border border-slate-200 p-4">
              <div className="skeleton h-3 w-32 rounded" />
              <div className="skeleton h-3 w-48 max-w-full rounded" />
              <div className="flex gap-2">
                <div className="skeleton h-9 min-w-0 flex-1 rounded-lg" />
                <div className="skeleton h-9 w-24 shrink-0 rounded-lg" />
              </div>
            </div>
            <div className="rounded-xl border border-dashed border-slate-200 p-4">
              <div className="skeleton mx-auto h-3 w-56 max-w-full rounded" />
            </div>
          </div>
        </div>
      ) : (
        <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          {/* Vista previa */}
          <div className="label-preview-parallax flex min-w-0 flex-col items-center gap-4 rounded-xl bg-slate-100/70 p-3 sm:p-6">
            <p className="text-xs font-semibold text-slate-500">
              {borrador.anchoMm} × {borrador.altoMm} mm · vista previa
            </p>
            <VistaPreviaEtiqueta
              anchoMm={borrador.anchoMm}
              altoMm={borrador.altoMm}
              margenMm={borrador.margenMm}
              elementos={borrador.elementos}
              datos={datos}
              seleccionadoId={elementoSel}
              onSeleccionar={setElementoSel}
              onMover={(id, x, y) => actualizarElemento(id, { xMm: x, yMm: y })}
              escala={escala}
            />
            <p className="max-w-xs text-center text-[11px] text-slate-400">
              Las barras son ilustrativas: el código real lo genera la impresora.
            </p>

            <div className="w-full max-w-md rounded-xl bg-white p-4">
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                Datos de muestra
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <Campo etiqueta="Nombre del producto">
                    <input value={datos.nombre} onChange={(e) => setDatos({ ...datos, nombre: e.target.value })} className={claseCampo} />
                  </Campo>
                </div>
                <Campo etiqueta="Código / SKU">
                  <input
                    value={datos.codigo}
                    onChange={(e) => setDatos({ ...datos, codigo: e.target.value, sku: e.target.value })}
                    className={claseCampo}
                  />
                </Campo>
                <CampoNumero etiqueta="Precio" valor={datos.precio} paso={1} min={0} onCambio={(v) => setDatos({ ...datos, precio: v })} />
              </div>
            </div>
          </div>

          {/* Panel de propiedades */}
          <div className="space-y-5">
            {/* Etiqueta */}
            <div className="space-y-3 rounded-xl border border-slate-200 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Etiqueta</p>
              <Campo etiqueta="Nombre de la plantilla *">
                <input maxLength={80} value={borrador.nombre} onChange={(e) => cambiar({ nombre: e.target.value })} className={claseCampo} />
              </Campo>
              <Campo etiqueta="Tipo de rollo *">
                <input maxLength={80} value={borrador.tipoRollo} onChange={(e) => cambiar({ tipoRollo: e.target.value })} className={claseCampo} />
              </Campo>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <CampoNumero etiqueta="Ancho (mm)" valor={borrador.anchoMm} min={MEDIDA_MIN} max={MEDIDA_MAX} onCambio={(v) => cambiarMedidas(v, borrador.altoMm)} />
                <CampoNumero etiqueta="Alto (mm)" valor={borrador.altoMm} min={MEDIDA_MIN} max={MEDIDA_MAX} onCambio={(v) => cambiarMedidas(borrador.anchoMm, v)} />
                <CampoNumero etiqueta="Margen (mm)" valor={borrador.margenMm} min={0} max={20} onCambio={(v) => cambiar({ margenMm: v })} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Campo etiqueta="Código de barras">
                  <select value={borrador.simbologia} onChange={(e) => cambiar({ simbologia: e.target.value as SimbologiaCodigo })} className={claseCampo}>
                    {SIMBOLOGIAS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </Campo>
                <Campo etiqueta="Perfil térmico">
                  <input maxLength={40} value={borrador.perfilTermico ?? ""} onChange={(e) => cambiar({ perfilTermico: e.target.value })} className={claseCampo} />
                </Campo>
              </div>
              <button
                type="button"
                onClick={girarEtiqueta}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B82B6E] hover:underline"
              >
                <RotateCw className="h-3.5 w-3.5" />
                Girar etiqueta ({borrador.orientacion === "vertical" ? "de pie" : "acostada"})
              </button>
            </div>

            {/* Lista de datos */}
            <div className="space-y-3 rounded-xl border border-slate-200 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Datos en la etiqueta</p>
              <div className="flex flex-wrap gap-1.5">
                {borrador.elementos.length === 0 && (
                  <p className="text-xs text-slate-400">Aún no hay datos. Agrega el primero abajo.</p>
                )}
                {borrador.elementos.map((e) => (
                  <button
                    key={e.id}
                    type="button"
                    onClick={() => setElementoSel(e.id)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      e.id === elementoSel
                        ? "bg-[#B82B6E] text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {NOMBRE_TIPO[e.tipo]}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <select value={tipoNuevo} onChange={(e) => setTipoNuevo(e.target.value as TipoElementoEtiqueta)} className={claseCampo}>
                  {(Object.keys(NOMBRE_TIPO) as TipoElementoEtiqueta[]).map((t) => (
                    <option key={t} value={t}>{NOMBRE_TIPO[t]}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={agregarElemento}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Plus className="h-4 w-4" />
                  Agregar
                </button>
              </div>
            </div>

            {/* Propiedades del dato seleccionado */}
            {elemento ? (
              <div className="space-y-3 rounded-xl border border-[#B82B6E]/30 bg-pink-50/40 p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wide text-[#B82B6E]">
                    {NOMBRE_TIPO[elemento.tipo]}
                  </p>
                  <button
                    type="button"
                    onClick={() => eliminarElemento(elemento.id)}
                    title="Quitar de la etiqueta"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <CampoNumero etiqueta="X (mm)" valor={elemento.xMm} min={0} onCambio={(v) => actualizarElemento(elemento.id, { xMm: v })} />
                  <CampoNumero etiqueta="Y (mm)" valor={elemento.yMm} min={0} onCambio={(v) => actualizarElemento(elemento.id, { yMm: v })} />
                  <CampoNumero etiqueta="Ancho" valor={elemento.anchoMm ?? 10} min={0.5} onCambio={(v) => actualizarElemento(elemento.id, { anchoMm: v })} />
                  <CampoNumero etiqueta="Alto" valor={elemento.altoMm ?? 5} min={0.5} onCambio={(v) => actualizarElemento(elemento.id, { altoMm: v })} />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Campo etiqueta="Rotación">
                    <select
                      value={elemento.rotacion ?? 0}
                      onChange={(e) => actualizarElemento(elemento.id, { rotacion: Number(e.target.value) as RotacionElemento })}
                      className={claseCampo}
                    >
                      {ROTACIONES.map((r) => (
                        <option key={r} value={r}>{r}°</option>
                      ))}
                    </select>
                  </Campo>
                  {(TIPOS_CON_TEXTO.includes(elemento.tipo) || elemento.tipo === "codigo_barras") && (
                    <CampoNumero
                      etiqueta="Tamaño de letra (pt)"
                      valor={elemento.tamanioFuente ?? 8}
                      min={4}
                      max={72}
                      paso={1}
                      onCambio={(v) => actualizarElemento(elemento.id, { tamanioFuente: v })}
                    />
                  )}
                </div>

                {elemento.tipo === "texto" && (
                  <Campo etiqueta="Texto">
                    <input
                      maxLength={120}
                      value={elemento.contenido ?? ""}
                      onChange={(e) => actualizarElemento(elemento.id, { contenido: e.target.value })}
                      className={claseCampo}
                    />
                  </Campo>
                )}

                {TIPOS_CON_TEXTO.includes(elemento.tipo) && (
                  <>
                    <Campo etiqueta="Alineación">
                      <select
                        value={elemento.alineacion ?? "izquierda"}
                        onChange={(e) =>
                          actualizarElemento(elemento.id, { alineacion: e.target.value as ElementoEtiqueta["alineacion"] })
                        }
                        className={claseCampo}
                      >
                        <option value="izquierda">Izquierda</option>
                        <option value="centro">Centro</option>
                        <option value="derecha">Derecha</option>
                      </select>
                    </Campo>
                    <div className="flex gap-4">
                      <label className="flex items-center gap-2 text-sm text-slate-700">
                        <input
                          type="checkbox"
                          checked={elemento.negrita ?? false}
                          onChange={(e) => actualizarElemento(elemento.id, { negrita: e.target.checked })}
                          className="h-4 w-4 accent-[#B82B6E]"
                        />
                        Negrita
                      </label>
                      <label className="flex items-center gap-2 text-sm text-slate-700">
                        <input
                          type="checkbox"
                          checked={elemento.mayusculas ?? false}
                          onChange={(e) => actualizarElemento(elemento.id, { mayusculas: e.target.checked })}
                          className="h-4 w-4 accent-[#B82B6E]"
                        />
                        Mayúsculas
                      </label>
                    </div>
                  </>
                )}

                {elemento.tipo === "codigo_barras" && (
                  <label className="flex items-center gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      checked={elemento.mostrarTextoCodigo ?? true}
                      onChange={(e) => actualizarElemento(elemento.id, { mostrarTextoCodigo: e.target.checked })}
                      className="h-4 w-4 accent-[#B82B6E]"
                    />
                    Mostrar el número debajo de las barras
                  </label>
                )}
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400">
                Selecciona un dato en la etiqueta o en la lista para editar su posición y formato.
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

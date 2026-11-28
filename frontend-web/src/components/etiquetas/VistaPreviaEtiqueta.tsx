import { useId, useRef, useState, type PointerEvent } from "react";
import type { ElementoEtiqueta } from "../../types/etiqueta";

// 1 punto tipográfico = 0.3528 mm. El SVG trabaja en milímetros.
const PT_A_MM = 0.3528;
const PASO_MM = 0.5; // al arrastrar, las posiciones se ajustan a medio milímetro

export interface DatosMuestra {
  nombre: string;
  sku: string;
  codigo: string;
  precio: number;
}

type Props = {
  anchoMm: number;
  altoMm: number;
  margenMm: number;
  elementos: ElementoEtiqueta[];
  datos: DatosMuestra;
  seleccionadoId: string | null;
  onSeleccionar: (id: string | null) => void;
  onMover: (id: string, xMm: number, yMm: number) => void;
  escala?: number; // píxeles por milímetro
};

function formatearPrecio(precio: number): string {
  return Number.isInteger(precio) ? `$${precio}` : `$${precio.toFixed(2)}`;
}

function valorDeElemento(el: ElementoEtiqueta, datos: DatosMuestra): string {
  switch (el.tipo) {
    case "nombre_producto":
      return datos.nombre;
    case "sku":
      return datos.sku;
    case "precio":
      return formatearPrecio(datos.precio);
    case "texto":
      return el.contenido ?? "";
    default:
      return "";
  }
}

function textoDeElemento(el: ElementoEtiqueta, datos: DatosMuestra): string {
  const texto = valorDeElemento(el, datos);
  return el.mayusculas ? texto.toUpperCase() : texto;
}

// Barras de apariencia realista generadas a partir del valor.
// Es solo una vista previa: el código real lo genera la impresora al imprimir.
function patronBarras(valor: string): number[] {
  const anchos = [2, 1, 1, 2, 3, 2]; // guarda de inicio
  for (let i = 0; i < valor.length; i++) {
    const c = valor.charCodeAt(i);
    for (let j = 0; j < 6; j++) {
      anchos.push(((c * 7 + j * 13 + i * 5) % 4) + 1);
    }
  }
  anchos.push(2, 3, 3, 1, 1, 1, 2); // guarda de fin
  return anchos;
}

function Barras({ valor, ancho, alto, x, y }: { valor: string; ancho: number; alto: number; x: number; y: number }) {
  const patron = patronBarras(valor || "0");
  const total = patron.reduce((a, b) => a + b, 0);
  const modulo = ancho / total;
  // Posición inicial de cada franja (barras en posiciones pares, espacios en impares)
  const inicios = patron.map((_, i) => patron.slice(0, i).reduce((a, b) => a + b, 0));
  return (
    <>
      {patron.map((w, i) =>
        i % 2 === 0 ? (
          <rect key={i} x={x + inicios[i] * modulo} y={y} width={w * modulo} height={alto} fill="#111" />
        ) : null
      )}
    </>
  );
}

// Dibuja el contenido de un elemento en su marco local (sin girar),
// centrado en el origen y de tamaño lw × lh milímetros.
function ContenidoElemento({
  el,
  datos,
  lw,
  lh,
}: {
  el: ElementoEtiqueta;
  datos: DatosMuestra;
  lw: number;
  lh: number;
}) {
  const fuenteMm = (el.tamanioFuente ?? 8) * PT_A_MM;

  if (el.tipo === "codigo_barras") {
    const conTexto = el.mostrarTextoCodigo ?? true;
    const altoTexto = conTexto ? fuenteMm * 1.05 : 0;
    const altoBarras = Math.max(0.5, lh - altoTexto);
    return (
      <>
        <Barras valor={datos.codigo} ancho={lw} alto={altoBarras} x={-lw / 2} y={-lh / 2} />
        {conTexto && (
          <text x={0} y={lh / 2 - fuenteMm * 0.2} fontSize={fuenteMm} textAnchor="middle" fill="#111">
            {datos.codigo}
          </text>
        )}
      </>
    );
  }

  if (el.tipo === "rectangulo") {
    return <rect x={-lw / 2} y={-lh / 2} width={lw} height={lh} fill="none" stroke="#111" strokeWidth={0.3} />;
  }

  if (el.tipo === "imagen_logo") {
    return (
      <>
        <rect x={-lw / 2} y={-lh / 2} width={lw} height={lh} fill="#f1f5f9" stroke="#94a3b8" strokeWidth={0.15} />
        <text x={0} y={0} fontSize={Math.min(lh, lw) * 0.35} textAnchor="middle" dominantBaseline="central" fill="#64748b">
          LOGO
        </text>
      </>
    );
  }

  const alineacion = el.alineacion ?? "izquierda";
  const anchor = alineacion === "centro" ? "middle" : alineacion === "derecha" ? "end" : "start";
  const tx = alineacion === "centro" ? 0 : alineacion === "derecha" ? lw / 2 : -lw / 2;
  return (
    <text
      x={tx}
      y={0}
      fontSize={fuenteMm}
      fontWeight={el.negrita ? 700 : 400}
      textAnchor={anchor}
      dominantBaseline="central"
      fill="#111"
    >
      {textoDeElemento(el, datos)}
    </text>
  );
}

export default function VistaPreviaEtiqueta({
  anchoMm,
  altoMm,
  margenMm,
  elementos,
  datos,
  seleccionadoId,
  onSeleccionar,
  onMover,
  escala = 8,
}: Props) {
  // useId puede traer caracteres que no sirven dentro de url(#...)
  const idBase = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const svgRef = useRef<SVGSVGElement>(null);
  const [arrastre, setArrastre] = useState<{ id: string; dx: number; dy: number } | null>(null);

  const aMm = (e: PointerEvent) => {
    const rect = svgRef.current!.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * anchoMm,
      y: ((e.clientY - rect.top) / rect.height) * altoMm,
    };
  };

  const iniciarArrastre = (e: PointerEvent, el: ElementoEtiqueta) => {
    e.stopPropagation();
    onSeleccionar(el.id);
    const p = aMm(e);
    setArrastre({ id: el.id, dx: p.x - el.xMm, dy: p.y - el.yMm });
    svgRef.current?.setPointerCapture(e.pointerId);
  };

  const mover = (e: PointerEvent) => {
    if (!arrastre) return;
    const el = elementos.find((x) => x.id === arrastre.id);
    if (!el) return;
    const p = aMm(e);
    const redondear = (v: number) => Math.round(v / PASO_MM) * PASO_MM;
    const maxX = Math.max(0, anchoMm - (el.anchoMm ?? 1));
    const maxY = Math.max(0, altoMm - (el.altoMm ?? 1));
    const x = Math.min(maxX, Math.max(0, redondear(p.x - arrastre.dx)));
    const y = Math.min(maxY, Math.max(0, redondear(p.y - arrastre.dy)));
    if (x !== el.xMm || y !== el.yMm) onMover(el.id, x, y);
  };

  const terminarArrastre = () => setArrastre(null);

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${anchoMm} ${altoMm}`}
      width={anchoMm * escala}
      height={altoMm * escala}
      onPointerMove={mover}
      onPointerUp={terminarArrastre}
      onPointerCancel={terminarArrastre}
      onPointerDown={() => onSeleccionar(null)}
      className="h-auto max-w-full touch-none select-none rounded-md shadow-md"
      style={{ fontFamily: "Arial, Helvetica, sans-serif" }}
    >
      {/* Papel */}
      <rect x={0} y={0} width={anchoMm} height={altoMm} rx={1.2} fill="#fff" stroke="#cbd5e1" strokeWidth={0.15} />

      {/* Margen de seguridad */}
      {margenMm > 0 && (
        <rect
          x={margenMm}
          y={margenMm}
          width={Math.max(0, anchoMm - margenMm * 2)}
          height={Math.max(0, altoMm - margenMm * 2)}
          fill="none"
          stroke="#f9a8d4"
          strokeWidth={0.12}
          strokeDasharray="0.6 0.6"
        />
      )}

      {elementos.map((el) => {
        const w = el.anchoMm ?? 10;
        const h = el.altoMm ?? 5;
        const rot = el.rotacion ?? 0;
        const girado = rot === 90 || rot === 270;
        // Marco local: el contenido se dibuja como si no estuviera girado
        const lw = girado ? h : w;
        const lh = girado ? w : h;
        const clipId = `${idBase}-${el.id}`;
        const seleccionado = el.id === seleccionadoId;

        return (
          <g key={el.id} onPointerDown={(e) => iniciarArrastre(e, el)} style={{ cursor: "move" }}>
            {/* Área de agarre (también permite arrastrar zonas vacías del elemento) */}
            <rect
              x={el.xMm}
              y={el.yMm}
              width={w}
              height={h}
              fill={seleccionado ? "rgba(184,43,110,0.08)" : "transparent"}
              stroke={seleccionado ? "#B82B6E" : "rgba(148,163,184,0.5)"}
              strokeWidth={seleccionado ? 0.2 : 0.08}
              strokeDasharray={seleccionado ? undefined : "0.5 0.5"}
            />
            <g transform={`translate(${el.xMm + w / 2} ${el.yMm + h / 2}) rotate(${rot})`}>
              <clipPath id={clipId}>
                <rect x={-lw / 2} y={-lh / 2} width={lw} height={lh} />
              </clipPath>
              <g clipPath={`url(#${clipId})`}>
                <ContenidoElemento el={el} datos={datos} lw={lw} lh={lh} />
              </g>
            </g>
          </g>
        );
      })}
    </svg>
  );
}

import { useState, type FormEvent } from "react";
import { Banknote, CreditCard, Loader2, QrCode, X } from "lucide-react";
import type { MetodoPago, TicketVenta } from "../../types/venta";
import { registrarVenta } from "../../services/ventaApi";
import { totalCarrito, useCartStore } from "../../store/useCartStore";
import { dinero } from "../caja/formato";

type Props = {
  onCerrar: () => void;
  onVentaRegistrada: (ticket: TicketVenta) => void;
};

const METODOS: { valor: MetodoPago; etiqueta: string; Icono: typeof Banknote }[] = [
  { valor: "efectivo", etiqueta: "Efectivo", Icono: Banknote },
  { valor: "tarjeta", etiqueta: "Tarjeta", Icono: CreditCard },
  { valor: "transferencia_qr", etiqueta: "Transf. / QR", Icono: QrCode },
];

// Billetes sugeridos: el total exacto y los billetes que lo cubren
function billetesSugeridos(total: number): number[] {
  const opciones = [Math.ceil(total)];
  for (const billete of [50, 100, 200, 500, 1000]) {
    const redondeo = Math.ceil(total / billete) * billete;
    if (redondeo > total) opciones.push(redondeo);
  }
  return [...new Set(opciones)].slice(0, 4);
}

export default function CobroModal({ onCerrar, onVentaRegistrada }: Props) {
  const renglones = useCartStore((s) => s.renglones);
  const total = totalCarrito(renglones);

  const [metodo, setMetodo] = useState<MetodoPago>("efectivo");
  const [recibido, setRecibido] = useState("");
  const [referencia, setReferencia] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  const recibidoNum = Number(recibido);
  const recibidoValido = recibido.trim() !== "" && Number.isFinite(recibidoNum);
  // Comparación en centavos
  const falta = metodo === "efectivo" && (!recibidoValido || Math.round(recibidoNum * 100) < Math.round(total * 100));
  const cambio = metodo === "efectivo" && recibidoValido && !falta ? recibidoNum - total : 0;

  const cobrar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (falta) {
      setError("El efectivo recibido no alcanza para cubrir el total.");
      return;
    }
    setEnviando(true);
    setError("");
    try {
      const ticket = await registrarVenta({
        items: renglones.map((r) => ({ productoId: r.producto.id, cantidad: r.cantidad })),
        pagos: [
          {
            metodo,
            monto: total,
            recibido: metodo === "efectivo" ? recibidoNum : undefined,
            referencia: metodo === "efectivo" ? undefined : referencia,
          },
        ],
      });
      onVentaRegistrada(ticket);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo registrar la venta.");
      setEnviando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-4 shadow-xl sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-serif text-xl font-bold text-[#3B2936]">Cobrar</h2>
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

        <div className="mb-5 rounded-xl bg-pink-50/60 py-4 text-center">
          <p className="text-xs font-semibold uppercase tracking-wide text-pink-700">Total a pagar</p>
          <p className="font-serif text-4xl font-extrabold text-pink-700">{dinero(total)}</p>
        </div>

        {error && (
          <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={cobrar} className="space-y-4">
          {/* Forma de pago */}
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Forma de pago">
            {METODOS.map(({ valor, etiqueta, Icono }) => (
              <button
                key={valor}
                type="button"
                role="radio"
                aria-checked={metodo === valor}
                onClick={() => {
                  setMetodo(valor);
                  setError("");
                }}
                className={`flex flex-col items-center justify-center rounded-xl border p-2.5 text-xs font-medium transition-all ${
                  metodo === valor
                    ? "border-pink-600 bg-pink-50/60 text-pink-700 shadow-xs"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                }`}
              >
                <Icono className="mb-1 h-4 w-4" />
                {etiqueta}
              </button>
            ))}
          </div>

          {metodo === "efectivo" ? (
            <div>
              <label htmlFor="efectivo-recibido" className="mb-1 block text-xs font-semibold text-slate-700">
                Efectivo recibido
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-slate-400">$</span>
                <input
                  id="efectivo-recibido"
                  type="number"
                  min="0"
                  step="0.01"
                  autoFocus
                  value={recibido}
                  onChange={(e) => setRecibido(e.target.value)}
                  placeholder={total.toFixed(2)}
                  className="w-full rounded-xl border border-slate-300 py-2.5 pl-7 pr-3 text-lg font-semibold focus:border-[#B82B6E] focus:outline-none"
                />
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {billetesSugeridos(total).map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setRecibido(String(b))}
                    className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {dinero(b)}
                  </button>
                ))}
              </div>
              <div className="mt-3 flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
                <span className="text-sm font-semibold text-slate-600">Cambio</span>
                <span className={`text-2xl font-extrabold ${falta && recibidoValido ? "text-rose-600" : "text-slate-900"}`}>
                  {falta && recibidoValido ? `Faltan ${dinero(total - recibidoNum)}` : dinero(cambio)}
                </span>
              </div>
            </div>
          ) : (
            <div>
              <label htmlFor="referencia-pago" className="mb-1 block text-xs font-semibold text-slate-700">
                Referencia o últimos 4 dígitos (opcional)
              </label>
              <input
                id="referencia-pago"
                maxLength={60}
                autoFocus
                value={referencia}
                onChange={(e) => setReferencia(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-[#B82B6E] focus:outline-none"
              />
              <p className="mt-1 text-[11px] text-slate-400">
                Confirma en la terminal o en la app del banco antes de registrar la venta.
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={enviando || (metodo === "efectivo" && falta)}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-pink-700 py-3.5 text-sm font-bold text-white shadow-md hover:bg-pink-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
          >
            {enviando && <Loader2 className="h-4 w-4 animate-spin" />}
            {enviando ? "Registrando venta..." : `Confirmar cobro de ${dinero(total)}`}
          </button>
        </form>
      </div>
    </div>
  );
}

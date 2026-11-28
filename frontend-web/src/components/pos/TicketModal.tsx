import { CheckCircle2, Printer, ShoppingBag } from "lucide-react";
import { NOMBRE_METODO_PAGO, type TicketVenta } from "../../types/venta";
import { dinero, hora } from "../caja/formato";
import { imprimirTicket } from "./imprimirTicket";

type Props = {
  ticket: TicketVenta;
  onNuevaVenta: () => void;
};

// Confirmación de venta con el ticket (cifras del servidor)
export default function TicketModal({ ticket, onNuevaVenta }: Props) {
  const cambio = ticket.pagos.reduce((s, p) => s + (p.cambio ?? 0), 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-sm flex-col overflow-hidden rounded-2xl bg-white p-4 shadow-xl sm:p-6">
        <div className="mb-4 flex flex-col items-center gap-1 text-center">
          <CheckCircle2 className="h-10 w-10 text-emerald-500" />
          <h2 className="font-serif text-xl font-bold text-[#3B2936]">Venta registrada</h2>
          <p className="text-xs text-slate-500">
            Folio <span className="font-bold text-slate-700">{ticket.folio}</span> · {hora(ticket.completadaEn)} ·{" "}
            {ticket.cajeroNombre}
          </p>
        </div>

        {cambio > 0 && (
          <div className="mb-4 rounded-xl bg-emerald-50 py-3 text-center">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Cambio a entregar</p>
            <p className="font-serif text-3xl font-extrabold text-emerald-700">{dinero(cambio)}</p>
          </div>
        )}

        <div className="-mx-1 flex-1 overflow-y-auto px-1 text-sm">
          <div className="space-y-1.5 border-y border-dashed border-slate-200 py-3">
            {ticket.items.map((i) => (
              <div key={i.productoId} className="flex justify-between gap-2">
                <span className="text-slate-700">
                  {i.cantidad} × {i.nombre}
                  {i.tono ? <span className="text-slate-400"> · {i.tono}</span> : null}
                </span>
                <span className="shrink-0 font-semibold text-slate-900">{dinero(i.totalLinea)}</span>
              </div>
            ))}
          </div>
          <div className="flex justify-between py-2 text-base font-bold text-slate-900">
            <span>Total ({ticket.articulos} {ticket.articulos === 1 ? "pieza" : "piezas"})</span>
            <span>{dinero(ticket.total)}</span>
          </div>
          {ticket.pagos.map((p, idx) => (
            <div key={idx} className="flex justify-between text-xs text-slate-500">
              <span>
                {NOMBRE_METODO_PAGO[p.metodo]}
                {p.recibido != null ? ` · recibido ${dinero(p.recibido)}` : ""}
                {p.referencia ? ` · ref. ${p.referencia}` : ""}
              </span>
              <span>{dinero(p.monto)}</span>
            </div>
          ))}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => imprimirTicket(ticket)}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-4 w-4" />
            Imprimir
          </button>
          <button
            type="button"
            onClick={onNuevaVenta}
            autoFocus
            className="flex items-center justify-center gap-2 rounded-xl bg-[#B82B6E] py-2.5 text-sm font-semibold text-white hover:bg-[#9d245d]"
          >
            <ShoppingBag className="h-4 w-4" />
            Nueva venta
          </button>
        </div>
      </div>
    </div>
  );
}

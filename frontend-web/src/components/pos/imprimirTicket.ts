// Imprime el ticket en formato de rollo térmico (80 mm) usando el diálogo
// de impresión del navegador, dentro de un iframe oculto.
import { NOMBRE_METODO_PAGO, type TicketVenta } from "../../types/venta";
import { dinero } from "../caja/formato";

const escapar = (texto: string) =>
  texto.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function htmlTicket(t: TicketVenta): string {
  const filas = t.items
    .map(
      (i) => `
      <tr><td colspan="2">${escapar(i.nombre)}${i.tono ? ` · ${escapar(i.tono)}` : ""}</td></tr>
      <tr class="det"><td>${i.cantidad} x ${dinero(i.precioUnitario)}</td><td class="der">${dinero(i.totalLinea)}</td></tr>`
    )
    .join("");

  const pagos = t.pagos
    .map((p) => {
      let html = `<tr><td>${NOMBRE_METODO_PAGO[p.metodo]}</td><td class="der">${dinero(p.monto)}</td></tr>`;
      if (p.recibido != null) html += `<tr class="det"><td>Recibido</td><td class="der">${dinero(p.recibido)}</td></tr>`;
      if (p.cambio != null) html += `<tr class="det"><td>Cambio</td><td class="der">${dinero(p.cambio)}</td></tr>`;
      if (p.referencia) html += `<tr class="det"><td>Ref.</td><td class="der">${escapar(p.referencia)}</td></tr>`;
      return html;
    })
    .join("");

  return `<!doctype html><html><head><meta charset="utf-8"><title>Ticket ${escapar(t.folio)}</title>
<style>
  @page { size: 80mm auto; margin: 4mm; }
  body { font-family: "Courier New", monospace; font-size: 12px; color: #000; margin: 0; width: 72mm; }
  h1 { font-size: 18px; text-align: center; margin: 0 0 2px; }
  .centro { text-align: center; }
  table { width: 100%; border-collapse: collapse; }
  td { padding: 1px 0; vertical-align: top; }
  .der { text-align: right; white-space: nowrap; }
  .det td { font-size: 11px; }
  .total td { font-size: 15px; font-weight: bold; padding-top: 4px; }
  hr { border: 0; border-top: 1px dashed #000; margin: 6px 0; }
</style></head><body>
  <h1>Chulamía</h1>
  <div class="centro">${escapar(t.sucursalNombre)}</div>
  <hr>
  <div>Folio: ${escapar(t.folio)}</div>
  <div>Fecha: ${escapar(t.completadaEn ?? "")}</div>
  <div>Atendió: ${escapar(t.cajeroNombre)} · Turno ${escapar(t.turnoNombre)}</div>
  <hr>
  <table>${filas}</table>
  <hr>
  <table>
    <tr class="det"><td>Piezas</td><td class="der">${t.articulos}</td></tr>
    <tr class="total"><td>TOTAL</td><td class="der">${dinero(t.total)}</td></tr>
  </table>
  <hr>
  <table>${pagos}</table>
  <hr>
  <div class="centro">¡Gracias por tu compra!</div>
</body></html>`;
}

export function imprimirTicket(ticket: TicketVenta): void {
  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;";
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument;
  if (!doc) {
    iframe.remove();
    return;
  }
  doc.open();
  doc.write(htmlTicket(ticket));
  doc.close();

  iframe.contentWindow?.focus();
  iframe.contentWindow?.print();
  // Se retira el iframe cuando termina el diálogo de impresión
  setTimeout(() => iframe.remove(), 1000);
}

import React, { useState } from 'react';
import { X, Printer, CheckCircle, Receipt } from 'lucide-react';
import { ventasSimuladas, pagosSimulados, turnosSimulados } from '../data/venta';
import type { Venta } from '../types/venta';

// Mapa auxiliar para mostrar los nombres de clientes simulados basados en su ID
const CLIENTES_MAP: Record<string, { nombre: string; tipo?: string }> = {
  'cli-vip-01': { nombre: 'Mariana López', tipo: 'Chula VIP (-10%)' },
  'cli-02': { nombre: 'Sofía Ramírez', tipo: 'Cliente Frecuente' },
  'cli-vip-02': { nombre: 'Valentina Gómez', tipo: 'Chula VIP (-10%)' },
};

export const HistorialPage: React.FC = () => {
  const [selectedTicket, setSelectedTicket] = useState<Venta | null>(null);
  const [cajaCerrada, setCajaCerrada] = useState(false);

  // 1. Obtener el turno actual (ej. turno matutino)
  const turnoActual = turnosSimulados.find((t) => t.id === 'turno-101');

  // 2. Cálculos dinámicos de los pagos correspondientes al turno/ventas
  const totalEfectivo = pagosSimulados
    .filter((p) => p.metodo === 'efectivo')
    .reduce((acc, p) => acc + p.monto, 0);

  const totalTarjeta = pagosSimulados
    .filter((p) => p.metodo === 'tarjeta')
    .reduce((acc, p) => acc + p.monto, 0);

  const totalTransferencia = pagosSimulados
    .filter((p) => p.metodo === 'transferencia_qr')
    .reduce((acc, p) => acc + p.monto, 0);

  const totalVentas = totalEfectivo + totalTarjeta + totalTransferencia;

  const handleCerrarCaja = () => {
    if (window.confirm(`¿Confirmar cierre de caja por $${totalVentas.toFixed(2)}?`)) {
      setCajaCerrada(true);
    }
  };

  return (
    <div className="min-h-screen bg-pink-50/30 font-sans text-slate-800">
      <main className="mx-auto max-w-7xl px-6 py-8">
        {/* Titulo y Botón Superior */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-serif text-3xl font-bold text-slate-900">
              Historial de Ventas y Cierre de Caja
            </h1>
            {turnoActual && (
              <p className="mt-1 text-sm text-slate-500">
                Fondo inicial: ${turnoActual.fondoInicial.toFixed(2)}
              </p>
            )}
          </div>
          <button
            onClick={handleCerrarCaja}
            disabled={cajaCerrada || ventasSimuladas.length === 0}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors ${
              cajaCerrada
                ? 'bg-emerald-600 cursor-not-allowed'
                : 'bg-pink-900/80 hover:bg-pink-900'
            }`}
          >
            {cajaCerrada ? (
              <>
                <CheckCircle className="h-4 w-4" />
                Caja Cerrada
              </>
            ) : (
              'Cerrar Caja'
            )}
          </button>
        </div>

        {/* Layout Principal: Transacciones + Resumen de Cierre */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          
          {/* Columna Izquierda: Tabla de Transacciones */}
          <div className="lg:col-span-8 rounded-2xl border border-pink-100 bg-white/80 p-6 shadow-sm backdrop-blur-xs">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="font-serif text-xl font-bold text-slate-800 flex items-center gap-2">
                <Receipt className="h-5 w-5 text-pink-700" />
                Transacciones Registradas
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-pink-100/60 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                    <th className="pb-3">Ticket</th>
                    <th className="pb-3">Cliente</th>
                    <th className="pb-3 text-center">Estado</th>
                    <th className="pb-3 text-right">Total</th>
                    <th className="pb-3 text-right">Revisión</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-pink-50">
                  {ventasSimuladas.map((venta) => {
                    const infoCliente = venta.clienteId ? CLIENTES_MAP[venta.clienteId] : null;
                    return (
                      <tr key={venta.id} className="group hover:bg-pink-50/40 transition-colors">
                        <td className="py-4 font-bold text-slate-800">{venta.folio}</td>
                        <td className="py-4 text-slate-600">
                          <div>{infoCliente ? infoCliente.nombre : 'Público General'}</div>
                          {infoCliente?.tipo && (
                            <span className="text-[11px] text-pink-600 font-medium">
                              {infoCliente.tipo}
                            </span>
                          )}
                        </td>
                        <td className="py-4 text-center">
                          <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            venta.estado === 'completada' ? 'bg-emerald-100/60 text-emerald-800' :
                            venta.estado === 'suspendida' ? 'bg-amber-100/60 text-amber-800' :
                            'bg-slate-100 text-slate-800'
                          }`}>
                            {venta.estado}
                          </span>
                        </td>
                        <td className="py-4 text-right font-bold text-slate-900">
                          ${venta.total.toFixed(2)}
                        </td>
                        <td className="py-4 text-right">
                          <button
                            onClick={() => setSelectedTicket(venta)}
                            className="text-xs font-semibold text-pink-700 underline underline-offset-2 hover:text-pink-900 transition-colors"
                          >
                            Revisar ticket
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Columna Derecha: Tarjeta Cierre de Caja */}
          <div className="lg:col-span-4 rounded-2xl border border-pink-100 bg-white/80 p-6 shadow-sm backdrop-blur-xs flex flex-col justify-between">
            <div>
              <h2 className="font-serif text-xl font-bold text-slate-900">Cierre de caja</h2>
              <p className="mt-0.5 text-xs text-slate-400">{turnoActual?.nombre || 'Turno Actual'}</p>

              <div className="mt-6 space-y-3 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Efectivo</span>
                  <span className="font-semibold text-slate-800">${totalEfectivo.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Tarjeta</span>
                  <span className="font-semibold text-slate-800">${totalTarjeta.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Transf. / QR</span>
                  <span className="font-semibold text-slate-800">${totalTransferencia.toFixed(2)}</span>
                </div>
              </div>
            </div>

            <div className="mt-8 border-t border-pink-100 pt-4">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Ingresos</span>
              <div className="mt-1 font-serif text-4xl font-extrabold text-pink-700">
                ${totalVentas.toFixed(2)}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* 2. MODAL DE DETALLE DE TICKET */}
      {selectedTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md animate-in fade-in zoom-in-95 duration-150 rounded-3xl bg-white p-6 shadow-2xl">
            
            {/* Header del Modal */}
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-serif text-2xl font-bold text-slate-900">
                  Ticket <span className="text-slate-500 font-sans text-xl">{selectedTicket.folio}</span>
                </h3>
                {selectedTicket.clienteId && CLIENTES_MAP[selectedTicket.clienteId]?.tipo && (
                  <p className="mt-0.5 text-xs text-pink-700 font-semibold">
                    {CLIENTES_MAP[selectedTicket.clienteId].tipo}
                  </p>
                )}
              </div>
              <button
                onClick={() => setSelectedTicket(null)}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Ítems del Ticket */}
            <div className="my-6 space-y-3">
              {selectedTicket.items.map((item, idx) => (
                <div key={idx} className="flex justify-between text-sm">
                  <span className="text-slate-700">
                    {item.producto?.nombre || 'Producto'}{' '}
                    <span className="text-slate-400">× {item.cantidad}</span>
                  </span>
                  <span className="font-bold text-slate-900">${item.totalLinea.toFixed(2)}</span>
                </div>
              ))}
            </div>

            {/* Desglose Financiero */}
            <div className="space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>${selectedTicket.subtotal.toFixed(2)}</span>
              </div>
              {selectedTicket.descuentoPromos > 0 && (
                <div className="flex justify-between font-medium text-pink-700">
                  <span>Descuentos aplicados</span>
                  <span>-${selectedTicket.descuentoPromos.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Impuesto IVA (16%)</span>
                <span>${selectedTicket.iva.toFixed(2)}</span>
              </div>
            </div>

            {/* Total Consolidado */}
            <div className="my-6 flex items-baseline justify-between border-t border-slate-100 pt-4">
              <span className="font-serif text-2xl font-bold text-slate-900">Total</span>
              <span className="font-serif text-3xl font-extrabold text-pink-700">
                ${selectedTicket.total.toFixed(2)}
              </span>
            </div>

            {/* Botón de Acción Reimprimir */}
            <button
              onClick={() => {
                alert(`Reimprimiendo ticket ${selectedTicket.folio}...`);
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-pink-700 py-3.5 text-sm font-semibold text-white shadow-md transition-colors hover:bg-pink-800 active:bg-pink-900"
            >
              <Printer className="h-4 w-4" />
              Reimprimir
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
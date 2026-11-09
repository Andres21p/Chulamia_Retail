import React, { useState } from 'react';
import { 
  MoreVertical, 
  Minus, 
  Plus, 
  Tag, 
  PauseCircle, 
  Banknote, 
  CreditCard, 
  QrCode, 
  Barcode 
} from 'lucide-react';

interface CartItem {
  id: string;
  initials: string;
  name: string;
  details: string;
  unitPrice: number;
  discountTag?: string;
  quantity: number;
}

export const CartSidebar: React.FC = () => {
  const [paymentMethod, setPaymentMethod] = useState<'efectivo' | 'tarjeta' | 'qr'>('efectivo');

  // Datos simulados del ticket activo
  const [items, setItems] = useState<CartItem[]>([
    {
      id: '1',
      initials: 'LV',
      name: 'Lip Velvet Matte Rosewood',
      details: 'Tono #04 Dusty Rose · SKU-LIP-8921',
      unitPrice: 420.0,
      discountTag: '+Descuento',
      quantity: 2,
    },
    {
      id: '2',
      initials: 'SI',
      name: 'Serum Iluminador Vitamina C',
      details: 'Gotero 30ml · SKU-SKN-4412',
      unitPrice: 680.0,
      discountTag: 'Promo Duo',
      quantity: 1,
    },
  ]);

  const updateQuantity = (id: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((item) => {
          if (item.id === id) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const subtotal = items.reduce((acc, item) => acc + item.unitPrice * item.quantity, 0);
  const discountVIP = subtotal * 0.1; // 10% Descuento VIP
  const taxIVA = (subtotal - discountVIP) * 0.16; // 16% IVA
  const total = subtotal - discountVIP + taxIVA;

  return (
    <aside className="flex w-full flex-col justify-between rounded-2xl border border-pink-100 bg-white p-4 shadow-sm lg:w-420px">
      <div className="space-y-4">
        {/* 1. Cabecera del Ticket */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-pink-100 px-2.5 py-1 text-xs font-bold text-pink-700">
              Ticket #CH-0842
            </span>
            <span className="text-xs font-medium text-slate-500">
              Chulamía Plza. la Luna
            </span>
          </div>
          <button className="text-slate-400 hover:text-slate-600">
            <MoreVertical className="h-4 w-4" />
          </button>
        </div>

        {/* 2. Miembro Club Chulamía (VIP) */}
        <div className="flex items-center justify-between rounded-xl border border-pink-100 bg-pink-50/50 p-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-pink-200 text-xs font-bold text-pink-800">
              VR
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-slate-800">Miembro</span>
                <span className="rounded bg-pink-700 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                  Chula VIP Oro
                </span>
              </div>
              <p className="text-[11px] text-pink-600">
                Club Chulamía · 150 Puntos Acumulados
              </p>
            </div>
          </div>
          <button className="text-xs font-medium text-pink-700 underline hover:text-pink-800">
            Cambiar
          </button>
        </div>

        {/* 3. Lista de Productos en Carrito */}
        <div className="max-h-280px space-y-3 overflow-y-auto pr-1">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex items-start justify-between rounded-xl border border-slate-100 bg-white p-2.5 shadow-2xs"
            >
              <div className="flex gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-pink-100/70 text-xs font-bold text-pink-700">
                  {item.initials}
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-800">{item.name}</h4>
                  <p className="text-[11px] text-slate-400">{item.details}</p>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-600">
                      ${item.unitPrice.toFixed(2)} c/u
                    </span>
                    {item.discountTag && (
                      <span className="rounded bg-pink-50 px-1.5 py-0.5 text-[10px] font-medium text-pink-600">
                        {item.discountTag}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-col items-end justify-between self-stretch">
                {/* Selector de Cantidad */}
                <div className="flex items-center gap-2 rounded-lg border border-slate-200 px-1.5 py-0.5 text-xs">
                  <button
                    onClick={() => updateQuantity(item.id, -1)}
                    className="text-slate-500 hover:text-slate-800"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="font-bold text-slate-800">{item.quantity}</span>
                  <button
                    onClick={() => updateQuantity(item.id, 1)}
                    className="text-slate-500 hover:text-slate-800"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
                {/* Total de Línea */}
                <span className="text-xs font-bold text-slate-900">
                  ${(item.unitPrice * item.quantity).toFixed(2)}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* 4. Acciones intermedias (Cupones / Suspender) */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50/50 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100">
            <Tag className="h-3.5 w-3.5 text-slate-500" />
            Cupón / Chula Puntos
          </button>
          <button className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50/50 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100">
            <PauseCircle className="h-3.5 w-3.5 text-slate-500" />
            Suspender Ticket
          </button>
        </div>

        {/* 5. Desglose de Totales */}
        <div className="space-y-1.5 border-t border-slate-100 pt-3 text-xs">
          <div className="flex justify-between text-slate-500">
            <span>Subtotal ({items.length} artículos)</span>
            <span>${subtotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-slate-500">
            <span>Descuento Chula VIP (-10%)</span>
            <span className="text-pink-600">-${discountVIP.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-slate-500">
            <span>Impuesto IVA (16% trasl.)</span>
            <span>${taxIVA.toFixed(2)}</span>
          </div>

          <div className="mt-3 flex items-baseline justify-between pt-2">
            <div>
              <span className="text-xs font-bold text-slate-900">Total a Pagar</span>
              <p className="text-[10px] text-slate-400">Moneda Nacional MXN</p>
            </div>
            <span className="font-serif text-2xl font-extrabold text-pink-700">
              ${total.toFixed(2)}
            </span>
          </div>
        </div>
      </div>

      {/* 6. Formas de Pago y Botón Principal */}
      <div className="mt-4 space-y-3">
        {/* Selector de Método de Pago con Atajos */}
        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={() => setPaymentMethod('efectivo')}
            className={`flex flex-col items-center justify-center rounded-xl border p-2 text-[11px] font-medium transition-all ${
              paymentMethod === 'efectivo'
                ? 'border-pink-600 bg-pink-50/60 text-pink-700 shadow-xs'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
            }`}
          >
            <Banknote className="mb-1 h-4 w-4" />
            Efectivo (F8)
          </button>
          <button
            onClick={() => setPaymentMethod('tarjeta')}
            className={`flex flex-col items-center justify-center rounded-xl border p-2 text-[11px] font-medium transition-all ${
              paymentMethod === 'tarjeta'
                ? 'border-pink-600 bg-pink-50/60 text-pink-700 shadow-xs'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
            }`}
          >
            <CreditCard className="mb-1 h-4 w-4" />
            Tarjeta (F9)
          </button>
          <button
            onClick={() => setPaymentMethod('qr')}
            className={`flex flex-col items-center justify-center rounded-xl border p-2 text-[11px] font-medium transition-all ${
              paymentMethod === 'qr'
                ? 'border-pink-600 bg-pink-50/60 text-pink-700 shadow-xs'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
            }`}
          >
            <QrCode className="mb-1 h-4 w-4" />
            Transf. / QR
          </button>
        </div>

        {/* Botón Principal de Cobro */}
        <button className="flex w-full items-center justify-between rounded-xl bg-pink-700 px-5 py-3.5 text-sm font-bold text-white shadow-md transition-colors hover:bg-pink-800 active:bg-pink-900">
          <span>Cobrar Ahora</span>
          <div className="flex items-center gap-2">
            <span>${total.toFixed(2)}</span>
            <span className="rounded bg-pink-900/60 px-1.5 py-0.5 text-[10px] font-semibold text-pink-100">
              F12
            </span>
          </div>
        </button>

        {/* Enlace secundario inferior */}
        <button className="flex w-full items-center justify-center gap-2 rounded-xl bg-pink-50/80 py-2 text-xs font-medium text-pink-700 hover:bg-pink-100">
          <Barcode className="h-4 w-4" />
          Crear e Imprimir Etiquetas Chulamía
        </button>
      </div>
    </aside>
  );
};
// Venta activa y carrito de compra (sin IVA: el total es la suma de los precios)
import { create } from "zustand";
import type { Producto } from "../types/inventario";

export interface RenglonCarrito {
  producto: Producto;
  cantidad: number;
}

interface CartState {
  renglones: RenglonCarrito[];
  /** Agrega una pieza; devuelve un mensaje si no se pudo (ej. sin stock) */
  agregar: (producto: Producto) => string | null;
  cambiarCantidad: (productoId: string, delta: number) => void;
  quitar: (productoId: string) => void;
  vaciar: () => void;
  /** Actualiza el stock de los productos del carrito tras recargar el inventario */
  actualizarProductos: (productos: Producto[]) => void;
}

export const useCartStore = create<CartState>((set, get) => ({
  renglones: [],

  agregar: (producto) => {
    const actual = get().renglones.find((r) => r.producto.id === producto.id);
    const enCarrito = actual?.cantidad ?? 0;
    if (enCarrito + 1 > producto.stockActual) {
      return producto.stockActual === 0
        ? `"${producto.nombre}" no tiene existencias.`
        : `Solo hay ${producto.stockActual} de "${producto.nombre}".`;
    }
    set({
      renglones: actual
        ? get().renglones.map((r) => (r.producto.id === producto.id ? { ...r, cantidad: r.cantidad + 1 } : r))
        : [...get().renglones, { producto, cantidad: 1 }],
    });
    return null;
  },

  cambiarCantidad: (productoId, delta) => {
    set({
      renglones: get()
        .renglones.map((r) => {
          if (r.producto.id !== productoId) return r;
          const cantidad = Math.min(r.cantidad + delta, r.producto.stockActual);
          return { ...r, cantidad };
        })
        .filter((r) => r.cantidad > 0),
    });
  },

  quitar: (productoId) => set({ renglones: get().renglones.filter((r) => r.producto.id !== productoId) }),

  vaciar: () => set({ renglones: [] }),

  actualizarProductos: (productos) => {
    const porId = new Map(productos.map((p) => [p.id, p]));
    set({
      renglones: get()
        .renglones.map((r) => {
          const p = porId.get(r.producto.id);
          return p ? { producto: p, cantidad: Math.min(r.cantidad, p.stockActual) } : null;
        })
        .filter((r): r is RenglonCarrito => r !== null && r.cantidad > 0),
    });
  },
}));

// Totales en centavos para evitar errores de redondeo
export function totalCarrito(renglones: RenglonCarrito[]): number {
  const centavos = renglones.reduce(
    (s, r) => s + Math.round(r.producto.precioNormal * 100) * r.cantidad,
    0
  );
  return centavos / 100;
}

export function piezasCarrito(renglones: RenglonCarrito[]): number {
  return renglones.reduce((s, r) => s + r.cantidad, 0);
}

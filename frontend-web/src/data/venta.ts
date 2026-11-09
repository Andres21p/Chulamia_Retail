//Ventas simulados
//src/data/venta.ts

import type { Turno, Venta, Pago } from '../types/venta';
import { productosSimulados } from './productos';

export const turnosSimulados: Turno[] = [
  {
    id: 'turno-101',
    sucursalId: '1', 
    usuarioId: 'usr-01', 
    nombre: 'Turno Matutino - Boutique Centro',
    fondoInicial: 1500.00,
    estado: 'abierto',
    abiertoEn: '2026-03-01T08:00:00.000Z',
  },
  {
    id: 'turno-100',
    sucursalId: '1',
    usuarioId: 'usr-02',
    nombre: 'Turno Vespertino - Boutique Centro',
    fondoInicial: 1500.00,
    estado: 'cerrado',
    abiertoEn: '2026-02-28T14:00:00.000Z',
    cerradoEn: '2026-02-28T21:30:00.000Z',
  },
  {
    id: 'turno-201',
    sucursalId: '2', 
    usuarioId: 'usr-03',
    nombre: 'Turno Unificado - Plaza Sur',
    fondoInicial: 1000.00,
    estado: 'abierto',
    abiertoEn: '2026-03-01T10:00:00.000Z',
  },
];

export const ventasSimuladas: Venta[] = [
  {
    id: 'vta-001',
    folio: 'TCK-2026-001',
    sucursalId: '1',
    turnoId: 'turno-101',
    cajeroId: 'usr-01',
    clienteId: 'cli-vip-01', // Mariana López (Chula VIP)
    estado: 'completada',
    subtotal: 1280.00,
    descuentoPromos: 128.00, // 10% Descuento Chula VIP
    iva: 184.32,
    total: 1336.32,
    creadaEn: '2026-03-01T10:15:00.000Z',
    items: [
      {
        id: 'vi-001',
        productoId: 'prod-101',
        producto: productosSimulados[0], // Labial Mate Terciopelo
        cantidad: 2,
        precioUnitario: 350.00,
        descuento: 70.00,
        totalLinea: 630.00,
      },
      {
        id: 'vi-002',
        productoId: 'prod-103',
        producto: productosSimulados[2], // Sérum Vitamina C
        cantidad: 1,
        precioUnitario: 720.00,
        descuento: 72.00,
        totalLinea: 648.00,
      },
    ],
  },
  {
    id: 'vta-002',
    folio: 'TCK-2026-002',
    sucursalId: '1',
    turnoId: 'turno-101',
    cajeroId: 'usr-01',
    clienteId: 'cli-02', // Sofía Ramírez
    estado: 'completada',
    subtotal: 980.00,
    descuentoPromos: 0.00,
    iva: 156.80,
    total: 1136.80,
    creadaEn: '2026-03-01T11:30:00.000Z',
    items: [
      {
        id: 'vi-003',
        productoId: 'prod-105',
        producto: productosSimulados[4], // Vestido Midi Camisero Lino
        cantidad: 1,
        precioUnitario: 980.00,
        descuento: 0.00,
        totalLinea: 980.00,
      },
    ],
  },
  {
    id: 'vta-003',
    folio: 'TCK-2026-003',
    sucursalId: '1',
    turnoId: 'turno-101',
    cajeroId: 'usr-01',
    clienteId: 'cli-vip-02', // Valentina Gómez
    estado: 'completada',
    subtotal: 890.00,
    descuentoPromos: 89.00,
    iva: 128.16,
    total: 929.16,
    creadaEn: '2026-03-01T12:45:00.000Z',
    items: [
      {
        id: 'vi-004',
        productoId: 'prod-104',
        producto: productosSimulados[3], // Bolso Crossbody
        cantidad: 1,
        precioUnitario: 890.00,
        descuento: 89.00,
        totalLinea: 801.00,
      },
    ],
  },
  {
    id: 'vta-004',
    folio: 'TCK-2026-004',
    sucursalId: '1',
    turnoId: 'turno-101',
    cajeroId: 'usr-01',
    estado: 'suspendida',
    subtotal: 580.00,
    descuentoPromos: 0.00,
    iva: 92.80,
    total: 672.80,
    creadaEn: '2026-03-01T13:20:00.000Z',
    items: [
      {
        id: 'vi-005',
        productoId: 'prod-102',
        producto: productosSimulados[1], // Base de Maquillaje Fluida
        cantidad: 1,
        precioUnitario: 580.00,
        descuento: 0.00,
        totalLinea: 580.00,
      },
    ],
  },
];

export const pagosSimulados: Pago[] = [
  {
    id: 'pag-001',
    ventaId: 'vta-001',
    metodo: 'tarjeta',
    monto: 1336.32,
    referencia: 'AUTH-982145',
  },
  {
    id: 'pag-002',
    ventaId: 'vta-002',
    metodo: 'efectivo',
    monto: 1136.80,
    recibido: 1200.00,
    cambio: 63.20,
  },
  {
    id: 'pag-003',
    ventaId: 'vta-003',
    metodo: 'transferencia_qr',
    monto: 929.16,
    referencia: 'SPEI-20260301-992',
  },
];

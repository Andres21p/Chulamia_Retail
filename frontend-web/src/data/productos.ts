//Productos de simulacion
//src/data/productos.ts

import type { Categoria, Producto, Existencia } from '../types/inventario';

export const categoriasSimuladas: Categoria[] = [
  {
    id: 'cat-1',
    nombre: 'Maquillaje y Cosméticos',
    orden: 1,
    activa: true,
  },
  {
    id: 'cat-2',
    nombre: 'Cuidado de la Piel (Skincare)',
    orden: 2,
    activa: true,
  },
  {
    id: 'cat-3',
    nombre: 'Bolsos y Accesorios',
    orden: 3,
    activa: true,
  },
  {
    id: 'cat-4',
    nombre: 'Moda y Ropa Femenina',
    orden: 4,
    activa: true,
  },
  {
    id: 'cat-5',
    nombre: 'Ediciones Especiales / Temporada',
    orden: 5,
    activa: false,
  },
];

export const productosSimulados: Producto[] = [
  {
    id: 'prod-101',
    categoriaId: 'cat-1',
    sku: 'MAQ-LAB-001',
    codigoBarras: '7509876543210',
    nombre: 'Labial Mate Terciopelo Larga Duración',
    tono: 'Rojo Pasión 04',
    marca: 'Maybelline',
    presentacion: 'Barra 4.5g',
    precioNormal: 350.00,
    precioPromocional: 299.00,
    stockMinimo: 8,
    fotoUrl: 'https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=500',
    estado: 'a_la_venta',
    creadoEn: '2026-01-10T08:30:00.000Z',
    actualizadoEn: '2026-02-15T14:20:00.000Z',
  },
  {
    id: 'prod-102',
    categoriaId: 'cat-1',
    sku: 'MAQ-BAS-002',
    codigoBarras: '7509876543211',
    nombre: 'Base de Maquillaje Fluida Cobertura Total',
    tono: 'Beige Warm 02',
    marca: 'L\'Oréal Paris',
    presentacion: 'Frasco Dosificador 30ml',
    precioNormal: 580.00,
    stockMinimo: 5,
    fotoUrl: 'https://images.unsplash.com/photo-1631729371254-42c2892f0e6e?w=500',
    estado: 'a_la_venta',
    creadoEn: '2026-01-12T10:00:00.000Z',
    actualizadoEn: '2026-02-20T11:15:00.000Z',
  },
  {
    id: 'prod-103',
    categoriaId: 'cat-2',
    sku: 'SKI-SER-003',
    codigoBarras: '7509876543212',
    nombre: 'Sérum Iluminador con Vitamina C y Ácido Hialurónico',
    marca: 'Michael Kors',
    presentacion: 'Gotero 50ml',
    precioNormal: 720.00,
    precioPromocional: 649.00,
    stockMinimo: 6,
    fotoUrl: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=500',
    estado: 'a_la_venta',
    creadoEn: '2026-01-15T09:00:00.000Z',
    actualizadoEn: '2026-02-28T16:45:00.000Z',
  },
  {
    id: 'prod-104',
    categoriaId: 'cat-3',
    sku: 'ACC-BOL-004',
    nombre: 'Bolso Crossbody de Piel Sintética con Cadena Dorada',
    marca: 'Zara',
    tono: 'Nude / Camel',
    presentacion: 'Pieza Individual',
    precioNormal: 890.00,
    stockMinimo: 3,
    fotoUrl: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=500',
    estado: 'por_exhibir',
    creadoEn: '2026-02-01T12:00:00.000Z',
    actualizadoEn: '2026-02-01T12:00:00.000Z',
  },
  {
    id: 'prod-105',
    categoriaId: 'cat-4',
    sku: 'ROP-VES-005',
    codigoBarras: '7509876543214',
    nombre: 'Vestido Midi Camisero de Lino',
    tono: 'Terracota',
    marca: 'H&M',
    presentacion: 'Talla M',
    precioNormal: 1150.00,
    precioPromocional: 980.00,
    stockMinimo: 4,
    fotoUrl: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=500',
    estado: 'a_la_venta',
    creadoEn: '2026-01-20T14:10:00.000Z',
    actualizadoEn: '2026-03-01T08:00:00.000Z',
  },
  {
    id: 'prod-106',
    categoriaId: 'cat-1',
    sku: 'MAQ-SOM-006',
    codigoBarras: '7509876543215',
    nombre: 'Paleta de Sombras Edición Primavera (12 tonos)',
    marca: 'Urban Decay',
    tono: 'Rose Gold & Earth',
    presentacion: 'Estuche Espejado 15g',
    precioNormal: 490.00,
    stockMinimo: 5,
    estado: 'descontinuado',
    descontinuadoEn: '2025-12-31T23:59:59.000Z',
    creadoEn: '2025-08-10T15:30:00.000Z',
    actualizadoEn: '2025-12-31T23:59:59.000Z',
  },
];

export const existenciasSimuladas: Existencia[] = [
  // Existencias en Sucursal Centro / Principal (id: '1')
  {
    productoId: 'prod-101',
    sucursalId: '1',
    cantidad: 24,
    actualizadoEn: '2026-03-01T10:00:00.000Z',
  },
  {
    productoId: 'prod-102',
    sucursalId: '1',
    cantidad: 15,
    actualizadoEn: '2026-03-01T10:00:00.000Z',
  },
  {
    productoId: 'prod-103',
    sucursalId: '1',
    cantidad: 18,
    actualizadoEn: '2026-03-01T10:00:00.000Z',
  },
  {
    productoId: 'prod-104',
    sucursalId: '1',
    cantidad: 2, // Bajo stock (menor a stockMinimo: 3)
    actualizadoEn: '2026-03-01T10:00:00.000Z',
  },
  {
    productoId: 'prod-105',
    sucursalId: '1',
    cantidad: 8,
    actualizadoEn: '2026-03-01T10:00:00.000Z',
  },
  {
    productoId: 'prod-106',
    sucursalId: '1',
    cantidad: 0,
    actualizadoEn: '2025-12-31T23:59:59.000Z',
  },

  // Existencias en Sucursal Plaza Comercial / Sur (id: '2')
  {
    productoId: 'prod-101',
    sucursalId: '2',
    cantidad: 5, // Bajo stock (menor a stockMinimo: 8)
    actualizadoEn: '2026-03-01T09:30:00.000Z',
  },
  {
    productoId: 'prod-102',
    sucursalId: '2',
    cantidad: 3, // Bajo stock (menor a stockMinimo: 5)
    actualizadoEn: '2026-03-01T09:30:00.000Z',
  },
  {
    productoId: 'prod-103',
    sucursalId: '2',
    cantidad: 12,
    actualizadoEn: '2026-03-01T09:30:00.000Z',
  },
  {
    productoId: 'prod-105',
    sucursalId: '2',
    cantidad: 2, // Bajo stock (menor a stockMinimo: 4)
    actualizadoEn: '2026-03-01T09:30:00.000Z',
  },
];
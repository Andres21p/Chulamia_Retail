//Configuración cliente HTTP base
// src/services/inventarioApi.ts

import type { Producto, Categoria, CategoriaResumen, Existencia } from "../types/inventario";

const API_URL = "http://localhost:3000/api/productos";
const API_CATEGORIAS_URL = "http://localhost:3000/api/categorias";
const API_EXISTENCIAS_URL = "http://localhost:3000/api/existencias";

export async function obtenerProductos(): Promise<Producto[]> {
  const respuesta = await fetch(API_URL);
  if (!respuesta.ok) {
    throw new Error("No fue posible consultar el catálogo de productos.");
  }
  return respuesta.json();
}

export async function obtenerProductoPorId(id: string): Promise<Producto> {
  const respuesta = await fetch(`${API_URL}/${id}`);
  if (!respuesta.ok) {
    throw new Error("No se encontró el producto solicitado.");
  }
  return respuesta.json();
}

export async function crearProducto(
  producto: Omit<Producto, "id" | "creadoEn" | "actualizadoEn">
): Promise<Producto> {
  const respuesta = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(producto),
  });

  const resultado = await respuesta.json();
  if (!respuesta.ok) {
    throw new Error(resultado.mensaje || "Error al crear el producto.");
  }
  return resultado;
}

export async function actualizarProducto(
  id: string,
  producto: Partial<Producto>
): Promise<Producto> {
  const respuesta = await fetch(`${API_URL}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(producto),
  });

  const resultado = await respuesta.json();
  if (!respuesta.ok) {
    throw new Error(resultado.mensaje || "Error al actualizar el producto.");
  }
  return resultado;
}

export async function eliminarProducto(id: string): Promise<void> {
  const respuesta = await fetch(`${API_URL}/${id}`, {
    method: "DELETE",
  });

  if (!respuesta.ok) {
    const resultado = await respuesta.json();
    throw new Error(resultado.mensaje || "Error al eliminar el producto.");
  }
}

export async function obtenerCategorias(): Promise<Categoria[]> {
  const respuesta = await fetch(API_CATEGORIAS_URL);
  if (!respuesta.ok) {
    throw new Error("No fue posible consultar las categorías.");
  }
  return respuesta.json();
}

export async function obtenerResumenCategorias(): Promise<CategoriaResumen[]> {
  const respuesta = await fetch(`${API_CATEGORIAS_URL}/resumen`);
  if (!respuesta.ok) {
    throw new Error("No fue posible obtener el resumen por categorías.");
  }
  return respuesta.json();
}

export async function obtenerExistenciasPorSucursal(sucursalId: string): Promise<Existencia[]> {
  const respuesta = await fetch(`${API_EXISTENCIAS_URL}?sucursalId=${sucursalId}`);
  if (!respuesta.ok) {
    throw new Error("No fue posible consultar el stock por sucursal.");
  }
  return respuesta.json();
}

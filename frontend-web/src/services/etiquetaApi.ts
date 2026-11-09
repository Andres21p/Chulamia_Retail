import type { 
  Impresora, 
  PlantillaEtiqueta, 
  TrabajoEtiquetas, 
  CrearPlantillaEtiquetaDTO, 
  SolicitarImpresionLoteDTO 
} from "../types/etiqueta";

const API_URL = "http://localhost:3000/api/etiquetas";

export async function obtenerImpresoras(): Promise<Impresora[]> {
  const respuesta = await fetch(`${API_URL}/impresoras`);
  if (!respuesta.ok) {
    throw new Error("No fue posible cargar las impresoras configuradas.");
  }
  return respuesta.json();
}

export async function obtenerPlantillas(): Promise<PlantillaEtiqueta[]> {
  const respuesta = await fetch(`${API_URL}/plantillas`);
  if (!respuesta.ok) {
    throw new Error("No se pudieron consultar las plantillas de etiqueta.");
  }
  return respuesta.json();
}

export async function crearPlantilla(
  datos: CrearPlantillaEtiquetaDTO
): Promise<PlantillaEtiqueta> {
  const respuesta = await fetch(`${API_URL}/plantillas`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(datos),
  });

  const resultado = await respuesta.json();
  if (!respuesta.ok) {
    throw new Error(resultado.mensaje || "Error al guardar la plantilla de etiqueta.");
  }
  return resultado;
}

export async function solicitarImpresionLote(
  lote: SolicitarImpresionLoteDTO
): Promise<TrabajoEtiquetas> {
  const respuesta = await fetch(`${API_URL}/imprimir`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(lote),
  });

  const resultado = await respuesta.json();
  if (!respuesta.ok) {
    throw new Error(resultado.mensaje || "Error al enviar el trabajo a la impresora.");
  }
  return resultado;
}
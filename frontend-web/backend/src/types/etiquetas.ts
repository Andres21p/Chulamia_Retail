export const conexionesImpresoraPermitidas = ["usb", "red", "bluetooth"] as const;

export type ConexionImpresora = (typeof conexionesImpresoraPermitidas)[number];

export interface Impresora {
  id: string;
  sucursal_id: string;
  sucursal_nombre?: string;
  nombre: string;
  conexion: ConexionImpresora;
  dpi: number;
  activa: boolean;
}

export interface NuevaImpresora {
  sucursal_id: string;
  nombre: string;
  conexion: ConexionImpresora;
  dpi: number;
  activa: boolean;
}

// ---------- Plantillas de etiqueta ----------

export const tiposElementoPermitidos = [
  "texto",
  "codigo_barras",
  "precio",
  "nombre_producto",
  "sku",
  "imagen_logo",
  "rectangulo",
] as const;
export type TipoElemento = (typeof tiposElementoPermitidos)[number];

export const simbologiasPermitidas = ["Code 128", "EAN-13", "EAN-8", "QR Code", "UPC-A"] as const;
export type Simbologia = (typeof simbologiasPermitidas)[number];

export const orientacionesPermitidas = ["apaisada", "vertical"] as const;
export type Orientacion = (typeof orientacionesPermitidas)[number];

export const rotacionesPermitidas = [0, 90, 180, 270] as const;
export type Rotacion = (typeof rotacionesPermitidas)[number];

export const alineacionesPermitidas = ["izquierda", "centro", "derecha"] as const;
export type Alineacion = (typeof alineacionesPermitidas)[number];

// Se guarda tal cual en la columna JSON `elementos` (en camelCase, igual que el frontend)
export interface ElementoEtiqueta {
  id: string;
  tipo: TipoElemento;
  xMm: number;
  yMm: number;
  anchoMm: number;
  altoMm: number;
  rotacion: Rotacion;
  contenido?: string;
  tamanioFuente?: number;
  negrita?: boolean;
  mayusculas?: boolean;
  alineacion?: Alineacion;
  mostrarTextoCodigo?: boolean;
}

export interface PlantillaEtiqueta {
  id: string;
  nombre: string;
  tipo_rollo: string;
  ancho_mm: number;
  alto_mm: number;
  margen_mm: number;
  simbologia: Simbologia;
  orientacion: Orientacion;
  perfil_termico: string | null;
  elementos: ElementoEtiqueta[];
  creada_por: string | null;
  creada_por_nombre?: string | null;
  creado_en: string;
}

export interface NuevaPlantilla {
  nombre: string;
  tipo_rollo: string;
  ancho_mm: number;
  alto_mm: number;
  margen_mm: number;
  simbologia: Simbologia;
  orientacion: Orientacion;
  perfil_termico: string | null;
  elementos: ElementoEtiqueta[];
  creada_por: string | null;
}

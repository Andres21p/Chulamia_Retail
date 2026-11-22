//src/types/etiqueta.ts
//impresoras, plantillas_etiqueta, trabajos_etiquetas

export type TipoConexionImpresora = 'usb' | 'red' | 'bluetooth';
export type OrientacionEtiqueta = 'apaisada' | 'vertical';
export type OrigenTrabajoEtiqueta = 'manual' | 'catalogo' | 'archivo';
export type EstadoTrabajoEtiqueta = 'en_cola' | 'impreso' | 'error';
export type SimbologiaCodigo = 'Code 128' | 'EAN-13' | 'EAN-8' | 'QR Code' | 'UPC-A';


export type TipoElementoEtiqueta = 
  | 'texto' 
  | 'codigo_barras' 
  | 'precio' 
  | 'nombre_producto' 
  | 'sku' 
  | 'imagen_logo' 
  | 'rectangulo';

export interface ElementoEtiqueta {
  id: string;
  tipo: TipoElementoEtiqueta;
  xMm: number; 
  yMm: number;
  anchoMm?: number; 
  altoMm?: number;       
  contenido?: string;     
  tamanioFuente?: number;
  negrita?: boolean;
  alineacion?: 'izquierda' | 'centro' | 'derecha';
  mostrarTextoCodigo?: boolean;
  rotacion?: RotacionElemento; // grados en sentido horario; 0 si no se indica
  mayusculas?: boolean;
}

export type RotacionElemento = 0 | 90 | 180 | 270;


export interface Impresora {
  id: string;
  sucursalId: string;
  sucursalNombre?: string;
  nombre: string;
  conexion: TipoConexionImpresora;
  dpi: number;
  activa: boolean;
}

export interface ImpresoraFormInput {
  sucursalId: string;
  nombre: string;
  conexion: TipoConexionImpresora;
  dpi: number;
  activa: boolean;
}

export interface PlantillaEtiqueta {
  id: string;
  nombre: string;
  tipoRollo: string;          
  anchoMm: number;  
  altoMm: number;
  margenMm: number; 
  simbologia: SimbologiaCodigo;
  orientacion: OrientacionEtiqueta;
  perfilTermico?: string; 
  elementos: ElementoEtiqueta[];
  creadaPor?: string;
  creadaPorNombre?: string;
  creadoEn?: string;
}

export interface TrabajoEtiquetaItem {
  id?: string;
  trabajoId?: string;
  productoId: string;
  cantidad: number;
  productoNombre?: string;
  sku?: string;
  precioNormal?: number;
}

export interface TrabajoEtiquetas {
  id: string;
  plantillaId: string;
  impresoraId: string;
  usuarioId: string;
  origen: OrigenTrabajoEtiqueta;
  archivoOrigen?: string;   
  estado: EstadoTrabajoEtiqueta;
  totalEtiquetas: number;
  items: TrabajoEtiquetaItem[];
  creadoEn: string;
  impresoEn?: string;
}


export interface CrearPlantillaEtiquetaDTO {
  nombre: string;
  tipoRollo: string;
  anchoMm: number;
  altoMm: number;
  margenMm: number;
  simbologia: SimbologiaCodigo;
  orientacion: OrientacionEtiqueta;
  perfilTermico?: string;
  elementos: ElementoEtiqueta[];
  creadaPor?: string; // solo se usa al crear
}

export interface SolicitarImpresionLoteDTO {
  plantillaId: string;
  impresoraId: string;
  origen: OrigenTrabajoEtiqueta;
  items: { productoId: string; cantidad: number }[];
}

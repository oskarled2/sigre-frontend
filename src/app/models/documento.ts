// Documentos que respaldan los requisitos de la ficha. Coincide con DocumentoResponse de sigre-modulo-cursos.
import type { Inscripcion } from "./curso";

/** CORREGIR: administración pidió subirlo de nuevo. */
export type EstadoDocumento = "PENDIENTE" | "APROBADO" | "CORREGIR";
export type TipoArchivo = "PDF" | "JPG" | "PNG";

export interface Documento {
  /** Cambia cada vez que se reemplaza el archivo. */
  id: number;
  tipo: TipoArchivo;
  tamano: number;
  fechaCarga: string;
  estado: EstadoDocumento;
  /** Qué debe corregir el participante. */
  motivo: string | null;
}

export interface Requisito {
  codigo: string;
  descripcion: string;
  entregado: boolean;
  /** Contiene datos de salud: exige la autorización de la sección Salud. */
  salud: boolean;
  documento: Documento | null;
}

/** Inscripción con documentos por revisar; desde es la carga más antigua. */
export interface DocumentosPendientes {
  inscripcion: Inscripcion;
  pendientes: number;
  desde: string;
}

const TIPO_POR_MIME: Record<string, TipoArchivo> = {
  "application/pdf": "PDF",
  "image/jpeg": "JPG",
  "image/png": "PNG",
};

export const FORMATOS_ACEPTADOS = Object.keys(TIPO_POR_MIME).join(",");
const TAMANO_MAXIMO = 10 * 1024 * 1024;

export const tipoDeArchivo = (archivo: Blob): TipoArchivo | null => TIPO_POR_MIME[archivo.type] ?? null;

/** Problema del archivo elegido, o null si se puede enviar. El servidor además comprueba el contenido. */
export function errorArchivo(archivo: Blob): string | null {
  if (!tipoDeArchivo(archivo)) return "El archivo debe ser un PDF o una foto JPG o PNG";
  if (archivo.size === 0) return "El archivo está vacío";
  if (archivo.size > TAMANO_MAXIMO) return "El archivo pesa demasiado. El límite es de 10 MB";
  return null;
}

export function tamanoLegible(bytes: number): string {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;
}

export function estadoRequisito({ entregado, documento }: Requisito): { texto: string; color: string } {
  if (documento?.estado === "CORREGIR") return { texto: "Por corregir", color: "text-amber-200" };
  if (entregado) return { texto: "Recibido", color: "text-green-200" };
  if (documento) return { texto: "En revisión", color: "text-panel-menta" };
  return { texto: "Pendiente", color: "text-panel-texto" };
}

/** Qué puede hacer cada quien con el archivo de un requisito. */
export function permisosDocumento(
  { entregado, salud, documento }: Requisito,
  { esPersonal, soloLectura, saludRegistrada }: { esPersonal: boolean; soloLectura: boolean; saludRegistrada: boolean },
) {
  const abierto = !soloLectura && (esPersonal || !entregado);
  return {
    subir: abierto && (!salud || saludRegistrada),
    faltaAutorizacion: abierto && salud && !saludRegistrada,
    borrar: documento !== null && (esPersonal || documento.estado !== "APROBADO"),
    revisar: esPersonal && !soloLectura && documento !== null,
    // Con archivo, lo que decide es la revisión
    marcarEnPapel: esPersonal && !soloLectura && documento === null,
  };
}

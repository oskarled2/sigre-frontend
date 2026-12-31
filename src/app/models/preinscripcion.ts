// Preinscripción por enlace: mismos nombres que la API de sigre-modulo-cursos.

import { ARL_VACIA, arlVacia, errorArl, type Arl, type DatosPersona } from "./cuenta";
import type { DatosFicha } from "./ficha";

export type EstadoPreinscripcion = "PENDIENTE" | "APROBADA" | "RECHAZADA";

/** Curso que recibe inscripciones; no incluye datos internos. */
export interface CursoAbierto {
  id: number;
  nombreCurso: string;
  duracionHoras: number | null;
  fechaInicio: string;
  fechaFin: string;
  lugar: string;
  conCupo: boolean;
}

export interface PreinscripcionRequest extends DatosPersona {
  idCurso: number;
  datos: DatosFicha;
  autoriza: true;
  versionAutorizacion: string;
}

export interface Preinscripcion extends DatosPersona {
  id: number;
  idCurso: number;
  nombreCurso: string;
  fechaInicioCurso: string;
  requiereArl: boolean;
  telefono: string;
  /** Solo mientras está pendiente: al revisarla se borran. */
  datos: { [K in keyof DatosFicha]: DatosFicha[K] | null } | null;
  fechaSolicitud: string;
  estado: EstadoPreinscripcion;
  motivoRechazo: string | null;
  fechaRevision: string | null;
  /** Cuenta que ya tiene ese documento. */
  cuentaExistente: { nombre: string; correo: string } | null;
}

/** Curso que pide el enlace: null si no es un enlace de inscripción y "todos" si no señala uno. */
export function cursoDelEnlace(consulta: string): number | "todos" | null {
  const valor = new URLSearchParams(consulta).get("inscripcion");
  if (valor === null) return null;
  return /^[1-9]\d{0,14}$/.test(valor) ? Number(valor) : "todos";
}

export function enlaceInscripcion(origen: string, idCurso: number | null): string {
  return `${origen}?inscripcion${idCurso === null ? "" : `=${idCurso}`}`;
}

/** ARL con que empieza la revisión: a quien no tiene cuenta se le adelanta el nombre que escribió. */
export function arlInicial(p: Preinscripcion): Arl {
  return { ...ARL_VACIA, nombre: p.cuentaExistente ? "" : (p.datos?.arl ?? "") };
}

/** Primer problema para aprobar, o null. Con cuenta se puede dejar vacía para usar la ARL ya guardada. */
export function errorAprobacion(p: Preinscripcion, arl: Arl): string | null {
  if (!p.requiereArl || (p.cuentaExistente && arlVacia(arl))) return null;
  return errorArl(arl) ?? (arl.nivelRiesgo === "V" ? null : "Este curso exige ARL nivel V");
}

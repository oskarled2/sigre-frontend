// Clases virtuales de un curso: enlace de la reunión, horario y materiales.

import type { CursoEvento } from "./curso";

export interface MaterialClase {
  nombre: string;
  url: string;
}

/** Cuerpo de POST /api/cursos/{id}/clases y PUT /api/clases/{id}. */
export interface ClaseVirtualRequest {
  idCurso: number;
  titulo: string;
  inicio: string; // ISO local: AAAA-MM-DDTHH:mm:ss
  fin: string;
  enlace: string;
  materiales: MaterialClase[];
}

export interface ClaseVirtual extends ClaseVirtualRequest {
  id: number;
}

export type EstadoClase = "PROXIMA" | "DISPONIBLE" | "FINALIZADA";

/** El participante puede entrar desde estos minutos antes del inicio. */
export const MINUTOS_ANTES = 15;

export function estadoClase(clase: Pick<ClaseVirtual, "inicio" | "fin">, ahora: Date = new Date()): EstadoClase {
  if (ahora >= new Date(clase.fin)) return "FINALIZADA";
  const apertura = new Date(clase.inicio).getTime() - MINUTOS_ANTES * 60_000;
  return ahora.getTime() >= apertura ? "DISPONIBLE" : "PROXIMA";
}

/** Los cursos solo presenciales no tienen clases virtuales. Si el curso no indica modalidad, se permite. */
export function admiteClases(curso: CursoEvento): boolean {
  return (curso.estado === "PROGRAMADO" || curso.estado === "EN_CURSO") && curso.modalidad !== "presencial";
}

/** Solo https: evita enlaces inseguros o con código (javascript:). */
export function enlaceValido(valor: string): boolean {
  try {
    return new URL(valor.trim()).protocol === "https:";
  } catch {
    return false;
  }
}

const PLATAFORMAS: [dominio: string, nombre: string][] = [
  ["meet.google.com", "Google Meet"],
  ["classroom.google.com", "Google Classroom"],
  ["meet.jit.si", "Jitsi Meet"],
  ["zoom.us", "Zoom"],
  ["teams.microsoft.com", "Microsoft Teams"],
  ["teams.live.com", "Microsoft Teams"],
  ["youtube.com", "YouTube"],
  ["youtu.be", "YouTube"],
  ["ecmtc.com.co", "Aula virtual ECM"],
  ["example.com", "Enlace de ejemplo"],
];

/** Nombre de la plataforma según el dominio del enlace. */
export function plataforma(enlace: string): string {
  if (!enlaceValido(enlace)) return "Enlace externo";
  const host = new URL(enlace.trim()).hostname;
  return PLATAFORMAS.find(([d]) => host === d || host.endsWith(`.${d}`))?.[1] ?? "Enlace externo";
}

/** Abre una reunión nueva en la cuenta de Google de quien dicta la clase. */
export const NUEVA_REUNION_MEET = "https://meet.google.com/new";

/** Google Meet gratis termina a los 60 minutos las reuniones de 3 o más personas. */
export const MINUTOS_MEET_GRATIS = 60;

/** Quita espacios y agrega https:// si falta: Meet suele copiar "meet.google.com/abc-defg-hij". */
export function normalizarEnlace(valor: string): string {
  const v = valor.trim();
  return /^[\w-]+(\.[\w-]+)+(\/|$)/.test(v) ? `https://${v}` : v;
}

/** "/new" crea una reunión distinta para cada persona: hay que pegar el enlace de la reunión ya creada. */
function esMeetSinReunion(enlace: string): boolean {
  const { hostname, pathname } = new URL(enlace.trim());
  return hostname === "meet.google.com" && /^\/(new\/?)?$/.test(pathname);
}

export function superaMeetGratis(inicio: string, fin: string): boolean {
  return new Date(fin).getTime() - new Date(inicio).getTime() > MINUTOS_MEET_GRATIS * 60_000;
}

/** Motivo por el que no se puede guardar la clase, o null si está bien. */
export function errorClase(datos: ClaseVirtualRequest, curso: CursoEvento, ahora: Date = new Date()): string | null {
  if (!admiteClases(curso)) return "El curso es presencial o ya terminó: no admite clases virtuales";
  if (!datos.titulo.trim()) return "Escribe el título de la clase";
  if (!(datos.fin > datos.inicio)) return "La hora de fin debe ser posterior a la de inicio";
  if (new Date(datos.fin) <= ahora) return "La clase debe terminar después de la hora actual";
  const dia = datos.inicio.slice(0, 10);
  if (dia < curso.fechaInicio.slice(0, 10) || dia > curso.fechaFin.slice(0, 10)) {
    return "La clase debe estar dentro de las fechas del curso";
  }
  if (!enlaceValido(datos.enlace)) return "El enlace de la clase debe empezar por https://";
  if (esMeetSinReunion(datos.enlace)) {
    return "Pega el enlace de la reunión que creaste, por ejemplo https://meet.google.com/abc-defg-hij";
  }
  if (datos.materiales.some((m) => !m.nombre.trim() || !enlaceValido(m.url))) {
    return "Cada material necesita un nombre y un enlace que empiece por https://";
  }
  return null;
}

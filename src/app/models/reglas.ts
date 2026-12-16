// Reglas de negocio de SIGRE para cursos de Trabajo Seguro en Alturas (Resolución 4272 de 2021).
// Salen del levantamiento de requisitos (RF-01 a RF-03), del script de base de datos
// (afiliaciones_arl, matriculas_inscripcion, evaluaciones_certificados) y de los casos de prueba CP-01 a CP-08.
// Son funciones puras: las usan el modo demostración, las pantallas y las pruebas.

import type { CursoEvento, Inscripcion } from "./curso";

/** RF-02: cada pista de entrenamiento admite como máximo 15 personas. */
export const AFORO_MAXIMO_PISTA = 15;

/** Escala de notas de evaluaciones_certificados: DECIMAL(4,2) entre 0 y 10. */
export const NOTA_MAXIMA = 10;
/** Nota definitiva mínima para aprobar y recibir el certificado. */
export const NOTA_MINIMA_APROBACION = 7;

export type NivelRiesgo = "I" | "II" | "III" | "IV" | "V";

/** Tabla afiliaciones_arl. */
export interface AfiliacionARL {
  idUsuario: number;
  nombreArl: string;
  nivelRiesgo: NivelRiesgo;
  fechaInicioCobertura: string; // AAAA-MM-DD
  fechaFinCobertura: string;
}

/** Certificado emitido (parte de evaluaciones_certificados). */
export interface Certificado {
  numero: string;
  hash: string; // SHA-256 en hexadecimal
  fechaExpedicion: string; // AAAA-MM-DD
  fechaVencimiento: string;
  idInscripcion: number;
  idUsuario: number;
  nombreUsuario: string;
  nombreCurso: string;
  duracionHoras: number;
  notaDefinitiva: number;
}

export interface ResultadoVerificacion {
  certificado: Certificado;
  /** El hash guardado coincide con el que se calcula a partir de los datos. */
  integro: boolean;
  /** La fecha de vencimiento no ha pasado. */
  vigente: boolean;
}

/** Los cursos de alturas exigen ARL nivel V (requisito_nivel_riesgo de cursos_tsa). */
export function requiereARL(curso: Pick<CursoEvento, "nombreCurso">): boolean {
  return /altura|tsa/i.test(curso.nombreCurso);
}

/** Vigencia del certificado: 12 meses el reentrenamiento, 18 meses los demás cursos. */
export function vigenciaMeses(curso: Pick<CursoEvento, "nombreCurso">): number {
  return /reentrenamiento/i.test(curso.nombreCurso) ? 12 : 18;
}

/**
 * RF-01: la ARL debe ser nivel V y cubrir todas las fechas del curso.
 * Devuelve null si cumple; si no, el motivo para mostrar al participante.
 */
export function motivoRechazoARL(arl: AfiliacionARL | null, curso: CursoEvento): string | null {
  if (!requiereARL(curso)) return null;
  if (!arl) return "No tienes una afiliación a ARL registrada. Es obligatoria para los cursos de alturas.";
  if (arl.nivelRiesgo !== "V") {
    return `Tu ARL (${arl.nombreArl}) es nivel ${arl.nivelRiesgo}; los cursos de alturas exigen nivel V.`;
  }
  const inicioCurso = curso.fechaInicio.slice(0, 10);
  const finCurso = curso.fechaFin.slice(0, 10);
  if (arl.fechaInicioCobertura > inicioCurso || arl.fechaFinCobertura < finCurso) {
    return `La cobertura de tu ARL (hasta ${arl.fechaFinCobertura}) no cubre todas las fechas del curso.`;
  }
  return null;
}

/** Contenido del código QR de una inscripción (matriculas_inscripcion.codigo_qr). */
export function codigoQR(inscripcion: Pick<Inscripcion, "id" | "idUsuario">): string {
  return `SIGRE-INS-${inscripcion.id}-${inscripcion.idUsuario}`;
}

/** Lee un código QR de SIGRE. Devuelve null si el texto no tiene el formato esperado. */
export function leerCodigoQR(texto: string): { idInscripcion: number; idUsuario: number } | null {
  const m = texto.trim().match(/^SIGRE-INS-(\d+)-(\d+)$/i);
  return m ? { idInscripcion: Number(m[1]), idUsuario: Number(m[2]) } : null;
}

/** Nota definitiva = (teórica + práctica) / 2, con dos decimales (columna generada en MySQL). */
export function notaDefinitiva(teorica: number, practica: number): number {
  return Math.round(((teorica + practica) / 2) * 100) / 100;
}

/** Devuelve el error si la nota está fuera de la escala 0 a 10. */
export function validarNota(nombre: string, valor: number): string | null {
  if (!Number.isFinite(valor) || valor < 0 || valor > NOTA_MAXIMA) {
    return `La nota ${nombre} debe estar entre 0 y ${NOTA_MAXIMA}`;
  }
  return null;
}

/** Suma meses a una fecha AAAA-MM-DD sin pasar por UTC. */
export function sumarMeses(fechaISO: string, meses: number): string {
  const [a, m, d] = fechaISO.slice(0, 10).split("-").map(Number);
  const f = new Date(a, m - 1 + meses, d);
  return `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, "0")}-${String(f.getDate()).padStart(2, "0")}`;
}

/** Texto que firma el hash: si alguien cambia un dato del certificado, el hash deja de coincidir. */
export function contenidoFirmado(c: Omit<Certificado, "hash">): string {
  return [
    c.numero,
    c.idUsuario,
    c.nombreUsuario,
    c.nombreCurso,
    c.duracionHoras,
    c.notaDefinitiva.toFixed(2),
    c.fechaExpedicion,
    c.fechaVencimiento,
  ].join("|");
}

export async function sha256(texto: string): Promise<string> {
  const datos = new TextEncoder().encode(texto);
  const resumen = await crypto.subtle.digest("SHA-256", datos);
  return [...new Uint8Array(resumen)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function firmarCertificado(c: Omit<Certificado, "hash">): Promise<Certificado> {
  return { ...c, hash: await sha256(contenidoFirmado(c)) };
}

export async function verificarIntegridad(c: Certificado): Promise<boolean> {
  const { hash, ...resto } = c;
  return (await sha256(contenidoFirmado(resto))) === hash;
}

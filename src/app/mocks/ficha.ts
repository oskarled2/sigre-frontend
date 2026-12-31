// Datos de la ficha para el modo demostración. Con backend, el texto y los requisitos vienen de la API.

import type { Requisito } from "../models/documento";
import type { TextoAutorizacion } from "../models/ficha";

export const autorizacionDemo: TextoAutorizacion = {
  version: "demo",
  texto:
    "Autorizo a E.C.M. TRAINING CENTER HSEQ S.A.S. a usar los datos de salud de esta ficha únicamente para verificar " +
    "que puedo realizar la formación de forma segura y para atenderme en una emergencia. Sé que son datos sensibles, " +
    "que no estoy obligado a entregarlos y que solo los verán la administración y la coordinación de E.C.M. Puedo " +
    "consultarlos, corregirlos o pedir que se eliminen en cualquier momento (Ley 1581 de 2012).",
};

const ALTURAS: [string, string][] = [
  ["DOCUMENTO_IDENTIDAD", "Fotocopia de la cédula"],
  ["SEGURIDAD_SOCIAL", "Soporte vigente de seguridad social"],
  ["APTITUD_MEDICA_ALTURAS", "Certificado médico ocupacional de aptitud, vigencia de 1 año"],
  ["COMPETENCIA_LABORAL", "Certificado de competencia laboral, nivel avanzado o autorizado"],
  ["CURSO_ALTURAS_VIGENTE", "Copia del curso de alturas vigente"],
  ["CURSO_SG_SST", "Certificado del curso de SG-SST de 50 o 20 horas"],
  ["LECTOESCRITURA", "Competencia de lectoescritura"],
];

const CONFINADOS: [string, string][] = [
  ["DOCUMENTO_IDENTIDAD", "Fotocopia de la cédula"],
  ["SEGURIDAD_SOCIAL", "Soporte vigente de seguridad social"],
  ["APTITUD_MEDICA_CONFINADOS", "Certificado médico de aptitud en espacios confinados"],
  ["COMPETENCIA_LABORAL", "Certificado de competencia laboral, nivel avanzado o autorizado"],
  ["ENTRANTE_Y_VIGIA", "Certificado de entrante y vigía (aplica para supervisor)"],
  ["ALTURAS_AUTORIZADO", "Certificado de alturas nivel autorizado vigente (entrante, vigía y supervisor)"],
  ["LECTOESCRITURA", "Competencia de lectoescritura"],
];

/** Documentos que pide el curso según su nombre, igual que el backend cuando no se indica el programa. */
export function requisitosDemo(nombreCurso: string): Requisito[] {
  const nombre = nombreCurso.toLowerCase();
  const lista = nombre.includes("confinado") ? CONFINADOS : nombre.includes("altura") ? ALTURAS : [];
  return lista.map(([codigo, descripcion]) => ({
    codigo,
    descripcion,
    entregado: false,
    salud: codigo.startsWith("APTITUD_MEDICA"),
    documento: null,
  }));
}

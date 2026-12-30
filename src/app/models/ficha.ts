// Ficha de inscripción. Los nombres y las reglas coinciden con la API de sigre-modulo-cursos:
// FichaRequest, FichaResponse, SaludRequest y SaludResponse.

export type Regimen = "CONTRIBUTIVO" | "SUBSIDIADO" | "EXCEPTUADO" | "ESPECIAL";

export const REGIMEN_LABEL: Record<Regimen, string> = {
  CONTRIBUTIVO: "Contributivo",
  SUBSIDIADO: "Subsidiado",
  EXCEPTUADO: "Exceptuado",
  ESPECIAL: "Especial",
};

export interface DatosFicha {
  fechaNacimiento: string;
  telefono: string;
  empresa: string;
  cargo: string;
  areaTrabajo: string;
  sector: string;
  nivelEducativo: string;
  leeYEscribe: boolean | null;
  regimen: Regimen | "";
  arl: string;
  eps: string;
  afp: string;
  contactoEmergencia: string;
  telefonoEmergencia: string;
}

export interface Requisito {
  codigo: string;
  descripcion: string;
  entregado: boolean;
}

/** Respuesta de GET y PUT /api/inscripciones/{id}/ficha. */
export type Ficha = { [K in keyof DatosFicha]: DatosFicha[K] | null } & {
  saludRegistrada: boolean;
  requisitos: Requisito[];
};

export interface DatosSalud {
  grupoSanguineo: string;
  factorRh: string;
  tieneAlergias: boolean | null;
  alergias: string;
  tomaMedicamentos: boolean | null;
  medicamentos: string;
  lesionesRecientes: string;
  enfermedadesActuales: string;
  examenMedicoApto: boolean | null;
}

/** PENDIENTE: hoy no ha respondido. NO_ADMITIDO: declaró consumo hace menos de 24 horas. */
export type EstadoDeclaracion = "PENDIENTE" | "ADMITIDO" | "NO_ADMITIDO";

/** Antes de ingresar siempre se pide. Después solo se puede corregir la de hoy, mientras no haya notas. */
export function muestraDeclaracion(
  ins: { asistencia?: string | null; notaDefinitiva?: number | null },
  estado: EstadoDeclaracion,
): boolean {
  return !ins.asistencia || (ins.notaDefinitiva == null && estado !== "PENDIENTE");
}

/** Cuerpo de PUT /salud/consumo: consumo en las últimas 24 horas. */
export interface Consumo {
  alcohol: boolean;
  sustancias: boolean;
}

/** Respuesta de GET y PUT /api/inscripciones/{id}/ficha/salud. */
export type Salud = { [K in keyof DatosSalud]: DatosSalud[K] | null } & {
  medioAutorizacion: "APLICACION" | "FORMATO_FIRMADO";
  fechaAutorizacion: string;
  consumioAlcohol24h: boolean | null;
  consumioSustancias24h: boolean | null;
  estadoDeclaracion: EstadoDeclaracion;
  /** La respondió o corrigió administración, no el participante. */
  declaradoPorPersonal: boolean | null;
};

export interface TextoAutorizacion {
  version: string;
  texto: string;
}

/** Cuerpo de PUT /salud. Sin autorización solo sirve para que el personal corrija datos ya autorizados. */
export type SaludRequest = Partial<{ [K in keyof DatosSalud]: DatosSalud[K] | null }> & {
  autoriza?: true;
  versionAutorizacion?: string;
  /** Día en que el participante firmó el formato en papel; solo lo envía el personal. */
  fechaFirma?: string;
};

export const FICHA_VACIA: DatosFicha = {
  fechaNacimiento: "",
  telefono: "",
  empresa: "",
  cargo: "",
  areaTrabajo: "",
  sector: "",
  nivelEducativo: "",
  leeYEscribe: null,
  regimen: "",
  arl: "",
  eps: "",
  afp: "",
  contactoEmergencia: "",
  telefonoEmergencia: "",
};

export const SALUD_VACIA: DatosSalud = {
  grupoSanguineo: "",
  factorRh: "",
  tieneAlergias: null,
  alergias: "",
  tomaMedicamentos: null,
  medicamentos: "",
  lesionesRecientes: "",
  enfermedadesActuales: "",
  examenMedicoApto: null,
};

/** Pasa la respuesta del servidor al formulario: toma solo sus campos y cambia los textos nulos por vacíos. */
export function aFormulario<T extends object>(vacio: T, respuesta: { [K in keyof T]?: T[K] | null } | null): T {
  const form = { ...vacio };
  if (respuesta) for (const k of Object.keys(vacio) as (keyof T)[]) form[k] = respuesta[k] ?? vacio[k];
  return form;
}

/** Quita espacios sobrantes y envía null en lugar de textos vacíos. */
export function limpiar<T extends object>(datos: T): { [K in keyof T]: T[K] | null } {
  return Object.fromEntries(
    Object.entries(datos).map(([k, v]) => [k, typeof v === "string" ? v.trim() || null : v]),
  ) as { [K in keyof T]: T[K] | null };
}

const TELEFONO = /^\+?[0-9 ()-]{7,19}$/;

/** Primer problema de los datos generales, o null si están bien. */
export function errorFicha(f: DatosFicha, hoy: string): string | null {
  const falta = (v: string) => v.trim() === "";
  if (falta(f.fechaNacimiento)) return "Indica la fecha de nacimiento";
  if (f.fechaNacimiento >= hoy) return "La fecha de nacimiento debe ser anterior a hoy";
  if (!TELEFONO.test(f.telefono.trim())) return "Escribe un teléfono válido, de 7 a 19 números";
  if (falta(f.cargo)) return "Escribe el cargo";
  if (falta(f.nivelEducativo)) return "Escribe el nivel educativo";
  if (f.leeYEscribe === null) return "Indica si sabe leer y escribir";
  if (falta(f.eps)) return "Escribe la EPS";
  if (!f.regimen) return "Selecciona el régimen de salud";
  if (falta(f.arl)) return "Escribe la ARL";
  if (falta(f.contactoEmergencia)) return "Escribe el nombre del contacto de emergencia";
  if (!TELEFONO.test(f.telefonoEmergencia.trim())) return "Escribe un teléfono de emergencia válido, de 7 a 19 números";
  return null;
}

/** Primer problema de los datos de salud, o null si están bien. Ninguna respuesta es obligatoria. */
export function errorSalud(s: DatosSalud): string | null {
  if (s.tieneAlergias && !s.alergias.trim()) return "Escribe cuáles alergias";
  if (s.tomaMedicamentos && !s.medicamentos.trim()) return "Escribe cuáles medicamentos";
  return null;
}

/** Datos listos para enviar: si cambió la respuesta a "No", el detalle que había escrito no se guarda. */
export function saludParaEnviar(s: DatosSalud) {
  return limpiar({
    ...s,
    alergias: s.tieneAlergias ? s.alergias : "",
    medicamentos: s.tomaMedicamentos ? s.medicamentos : "",
  });
}

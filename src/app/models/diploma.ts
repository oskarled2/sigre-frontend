// Datos que se imprimen en el diploma (DiplomaResponse del backend). Lo que llega vacío no se imprime.

export type DisenoDiploma = "ECM" | "AZUL";

export const DISENOS: { id: DisenoDiploma; nombre: string }[] = [
  { id: "ECM", nombre: "ECM (verde)" },
  { id: "AZUL", nombre: "Azul y dorado" },
];

/** Datos de E.C.M.; los legales solo los entrega el servidor. */
export interface InstitucionDiploma {
  nombre: string;
  ciudad: string;
  nit?: string | null;
  licencia?: string | null;
  aprobacion?: string | null;
  certificacion?: string | null;
  representante?: string | null;
  licenciaRepresentante?: string | null;
  correo?: string | null;
  direccion?: string | null;
  web?: string | null;
  telefono?: string | null;
}

export interface DatosDiploma {
  diseno: DisenoDiploma;
  numero: string;
  nombreParticipante: string;
  tipoDocumento?: string | null;
  numeroDocumento?: string | null;
  nombreCurso: string;
  programa?: "ALTURAS" | "CONFINADOS" | null;
  duracionHoras: number;
  resolucion?: string | null;
  fechaInicio: string; // AAAA-MM-DD
  fechaFin: string;
  fechaExpedicion: string;
  empresa?: string | null;
  nitEmpresa?: string | null;
  representanteEmpresa?: string | null;
  arl?: string | null;
  entrenador?: string | null;
  licenciaEntrenador?: string | null;
  institucion: InstitucionDiploma;
}

export const INSTITUCION_SIN_DATOS_LEGALES: InstitucionDiploma = {
  nombre: "ECM TRAINING CENTER HSEQ SAS",
  ciudad: "Cartagena",
};

/** Programa y norma según el nombre del curso, igual que ProgramaFormacion en el backend. */
export function programaDeCurso(nombre: string): Pick<DatosDiploma, "programa" | "resolucion"> {
  if (/confinado/i.test(nombre)) return { programa: "CONFINADOS", resolucion: "Resolución 0491 de 2020" };
  if (/altura/i.test(nombre)) return { programa: "ALTURAS", resolucion: "Resolución 4272 de 2021" };
  return { programa: null, resolucion: null };
}

export function encabezado(programa: DatosDiploma["programa"]): string {
  const base = "CERTIFICACIÓN DE FORMACIÓN Y ENTRENAMIENTO";
  if (programa === "ALTURAS") return `${base} PARA TRABAJOS EN ALTURAS`;
  if (programa === "CONFINADOS") return `${base} PARA TRABAJOS EN ESPACIOS CONFINADOS`;
  return base;
}

const UNIDADES =
  "CERO UNA DOS TRES CUATRO CINCO SEIS SIETE OCHO NUEVE DIEZ ONCE DOCE TRECE CATORCE QUINCE DIECISÉIS DIECISIETE DIECIOCHO DIECINUEVE VEINTE VEINTIUNA VEINTIDÓS VEINTITRÉS VEINTICUATRO VEINTICINCO VEINTISÉIS VEINTISIETE VEINTIOCHO VEINTINUEVE".split(" ");
const DECENAS = ["TREINTA", "CUARENTA", "CINCUENTA", "SESENTA", "SETENTA", "OCHENTA", "NOVENTA"];

/** 8 → "OCHO 8 horas", como lo escribe E.C.M. Desde 100 va solo el número. */
export function horasEnLetras(horas: number): string {
  const unidad = horas === 1 ? "hora" : "horas";
  if (!Number.isInteger(horas) || horas < 1 || horas > 99) return `${horas} ${unidad}`;
  const resto = horas % 10;
  const letras =
    horas < 30 ? UNIDADES[horas] : DECENAS[Math.floor(horas / 10) - 3] + (resto ? ` Y ${UNIDADES[resto]}` : "");
  return `${letras} ${horas} ${unidad}`;
}

/** "MARÍA DE LOS ÁNGELES" → "María de los Ángeles": la letra cursiva no se lee en mayúsculas. */
export function nombrePropio(nombre: string): string {
  return nombre
    .toLowerCase()
    .replace(/(^|[\s'-])\p{L}/gu, (l) => l.toUpperCase())
    .replace(/ (De|Del|La|Las|Los|Y)(?= )/g, (p) => p.toLowerCase());
}

/** Tamaño de letra para que un texto largo quepa en una línea. `proporcion` es el ancho medio de cada letra. */
export function tamanoQueCabe(texto: string, base: number, ancho: number, proporcion: number): number {
  return Math.min(base, ancho / (Math.max(1, texto.length) * proporcion));
}

export function nombreArchivo(d: Pick<DatosDiploma, "nombreParticipante" | "nombreCurso">): string {
  const limpio = (v: string) => v.trim().replace(/[\\/:*?"<>|]+/g, "").replace(/\s+/g, "_");
  return `Diploma_${limpio(d.nombreParticipante)}_${limpio(d.nombreCurso)}.pdf`;
}

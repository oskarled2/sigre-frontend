// Cuentas de participantes e instructores: mismos nombres que CuentaRequest y CuentaResponse del backend.

export type RolCuenta = "ASISTENTE" | "INSTRUCTOR";

export const TIPO_DOCUMENTO_LABEL = {
  CC: "Cédula de ciudadanía",
  CE: "Cédula de extranjería",
  PPT: "Permiso por protección temporal",
  PEP: "Permiso especial de permanencia",
  PASAPORTE: "Pasaporte",
} as const;
export type TipoDocumento = keyof typeof TIPO_DOCUMENTO_LABEL;

export const NIVELES_ARL = ["I", "II", "III", "IV", "V"] as const;

export interface Licencia {
  especialidad: string;
  numero: string;
  /** AAAA-MM-DD */
  vencimiento: string;
}

export interface Arl {
  nombre: string;
  nivelRiesgo: string;
  inicio: string;
  fin: string;
}

export interface DatosPersona {
  tipoDocumento: TipoDocumento;
  numeroDocumento: string;
  nombre: string;
  apellido: string;
  correo: string;
}

export interface CuentaRequest extends DatosPersona {
  rol: RolCuenta;
  licencia?: Licencia;
  arl?: Arl;
}

export interface Cuenta extends DatosPersona {
  id: number;
  idInstructor: number | null;
  rol: RolCuenta;
  activo: boolean;
  /** Todavía tiene la contraseña temporal. */
  debeCambiarClave: boolean;
  fechaRegistro: string;
  licencia: Licencia | null;
  arl: Arl | null;
  /** Cursos sin terminar a cargo del instructor. */
  cursosPendientes: number;
}

export interface Pagina<T> {
  elementos: T[];
  /** Empieza en 0. */
  pagina: number;
  totalPaginas: number;
  total: number;
}

export interface FormularioCuenta extends DatosPersona {
  licencia: Licencia;
  arl: Arl;
}

export const nombreCompleto = (c: DatosPersona) => `${c.nombre} ${c.apellido}`;

export function aFormularioCuenta(c: Cuenta | null): FormularioCuenta {
  return {
    tipoDocumento: c?.tipoDocumento ?? "CC",
    numeroDocumento: c?.numeroDocumento ?? "",
    nombre: c?.nombre ?? "",
    apellido: c?.apellido ?? "",
    correo: c?.correo ?? "",
    licencia: { ...(c?.licencia ?? { especialidad: "", numero: "", vencimiento: "" }) },
    arl: { ...(c?.arl ?? ARL_VACIA) },
  };
}

export const ARL_VACIA: Arl = { nombre: "", nivelRiesgo: "", inicio: "", fin: "" };

export const arlVacia = (a: Arl) => !a.nombre.trim() && !a.nivelRiesgo && !a.inicio && !a.fin;

/** Primer problema de los datos de la persona, o null si están bien. */
export function errorPersona(f: DatosPersona): string | null {
  if (!f.nombre.trim()) return "Escribe el nombre";
  if (!f.apellido.trim()) return "Escribe el apellido";
  if (!/[a-z0-9]/i.test(f.numeroDocumento)) return "Escribe el número de documento";
  return /^\S+@\S+\.\S+$/.test(f.correo.trim()) ? null : "Escribe un correo válido";
}

/** Primer problema de una ARL que se empezó a llenar, o null si está completa. */
export function errorArl(a: Arl): string | null {
  if (!a.nombre.trim() || !a.nivelRiesgo || !a.inicio || !a.fin) return "Completa todos los datos de la ARL";
  return a.fin < a.inicio ? "La cobertura de la ARL no puede terminar antes de empezar" : null;
}

/** Primer problema del formulario, o null si se puede enviar. */
export function errorCuenta(f: FormularioCuenta, rol: RolCuenta, teniaArl: boolean): string | null {
  const problema = errorPersona(f);
  if (problema) return problema;
  if (rol === "INSTRUCTOR") {
    const l = f.licencia;
    return l.especialidad.trim() && l.numero.trim() && l.vencimiento ? null : "Completa los datos de la licencia SST";
  }
  if (arlVacia(f.arl)) return teniaArl ? "La ARL guardada no se puede borrar; corrige sus datos" : null;
  return errorArl(f.arl);
}

export function cuentaParaEnviar(f: FormularioCuenta, rol: RolCuenta): CuentaRequest {
  const { licencia, arl, ...persona } = f;
  return {
    ...persona,
    correo: persona.correo.trim(),
    rol,
    ...(rol === "INSTRUCTOR" && { licencia }),
    ...(rol === "ASISTENTE" && !arlVacia(arl) && { arl }),
  };
}

export const CLAVE_MINIMA = 10;

/** Revisión rápida antes de enviar; el servidor aplica además sus propias reglas. */
export function errorCambioClave(actual: string, nueva: string, repetida: string): string | null {
  if (!actual) return "Escribe tu contraseña actual";
  if (nueva.length < CLAVE_MINIMA) return `La contraseña nueva debe tener al menos ${CLAVE_MINIMA} caracteres`;
  if (nueva === actual) return "La contraseña nueva debe ser distinta de la actual";
  return nueva === repetida ? null : "Las contraseñas nuevas no coinciden";
}

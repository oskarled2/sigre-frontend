// Servicio de la ficha de inscripción. Igual que cursosService, tiene una versión para la API y otra en memoria.

import { apiFetch, ApiError, usaBackend } from "./http";
import type { Inscripcion } from "../models/curso";
import type { Consumo, DatosFicha, Ficha, Salud, SaludRequest, TextoAutorizacion } from "../models/ficha";
import { aFormulario, limpiar, SALUD_VACIA } from "../models/ficha";
import { autorizacionDemo, requisitosDemo } from "../mocks/ficha";
import { inscripcionActiva } from "../models/curso";

export interface FichaService {
  /** Texto que se muestra antes de pedir los datos de salud. */
  autorizacion(): Promise<TextoAutorizacion>;
  /** null si todavía no se ha llenado. */
  obtener(ins: Inscripcion): Promise<Ficha | null>;
  guardar(ins: Inscripcion, datos: DatosFicha): Promise<Ficha>;
  marcarRequisitos(ins: Inscripcion, entregados: string[]): Promise<Ficha>;
  /** null si no hay datos de salud. */
  obtenerSalud(ins: Inscripcion): Promise<Salud | null>;
  guardarSalud(ins: Inscripcion, datos: SaludRequest): Promise<Salud>;
  /** Declaración del día; decide si se admite en la capacitación. */
  declararConsumo(ins: Inscripcion, consumo: Consumo): Promise<Salud>;
  /** Retira la autorización y borra los datos de salud. */
  eliminarSalud(ins: Inscripcion): Promise<void>;
}

const nullSiNoExiste = <T,>(peticion: Promise<T>): Promise<T | null> =>
  peticion.catch((e) => {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  });

const ruta = (ins: Inscripcion, resto = "") => `/api/inscripciones/${ins.id}/ficha${resto}`;
const put = (cuerpo: unknown): RequestInit => ({ method: "PUT", body: JSON.stringify(cuerpo) });

export const httpFichaService: FichaService = {
  autorizacion: () => apiFetch("/api/autorizacion-salud"),
  obtener: (ins) => nullSiNoExiste(apiFetch<Ficha>(ruta(ins))),
  guardar: (ins, datos) => apiFetch(ruta(ins), put(limpiar(datos))),
  marcarRequisitos: (ins, entregados) => apiFetch(ruta(ins, "/requisitos"), put({ entregados })),
  obtenerSalud: (ins) => nullSiNoExiste(apiFetch<Salud>(ruta(ins, "/salud"))),
  guardarSalud: (ins, datos) => apiFetch(ruta(ins, "/salud"), put(datos)),
  declararConsumo: (ins, consumo) => apiFetch(ruta(ins, "/salud/consumo"), put(consumo)),
  eliminarSalud: (ins) => apiFetch(ruta(ins, "/salud"), { method: "DELETE" }),
};

export function crearFichaDemo(): FichaService {
  const fichas = new Map<number, Ficha>();
  const saludes = new Map<number, Salud>();

  const exigirActiva = (ins: Inscripcion) => {
    if (!inscripcionActiva(ins)) throw new ApiError("La inscripción está cancelada", 409);
  };
  const exigirFicha = (ins: Inscripcion) => {
    const ficha = fichas.get(ins.id);
    if (!ficha) throw new ApiError("Primero guarda los datos generales", 404);
    return ficha;
  };
  const guardarFicha = (ins: Inscripcion, ficha: Ficha) => {
    fichas.set(ins.id, ficha);
    return structuredClone(ficha);
  };

  return {
    async autorizacion() {
      return autorizacionDemo;
    },
    async obtener(ins) {
      return structuredClone(fichas.get(ins.id) ?? null);
    },
    async guardar(ins, datos) {
      exigirActiva(ins);
      const previa = fichas.get(ins.id);
      return guardarFicha(ins, {
        ...limpiar(datos),
        saludRegistrada: saludes.has(ins.id),
        requisitos: previa?.requisitos ?? requisitosDemo(ins.nombreCurso),
      });
    },
    async marcarRequisitos(ins, entregados) {
      exigirActiva(ins);
      const ficha = exigirFicha(ins);
      return guardarFicha(ins, {
        ...ficha,
        requisitos: ficha.requisitos.map((r) => ({ ...r, entregado: entregados.includes(r.codigo) })),
      });
    },
    async obtenerSalud(ins) {
      return structuredClone(saludes.get(ins.id) ?? null);
    },
    async guardarSalud(ins, { autoriza, versionAutorizacion: _version, fechaFirma, ...datos }) {
      exigirActiva(ins);
      const ficha = exigirFicha(ins);
      const previa = saludes.get(ins.id);
      if (!autoriza && !previa) throw new ApiError("Sin la autorización no se pueden guardar datos de salud", 400);
      const constancia = autoriza
        ? {
            medioAutorizacion: fechaFirma ? ("FORMATO_FIRMADO" as const) : ("APLICACION" as const),
            fechaAutorizacion: fechaFirma ?? new Date().toISOString(),
          }
        : { medioAutorizacion: previa!.medioAutorizacion, fechaAutorizacion: previa!.fechaAutorizacion };
      const declaracion = {
        consumioAlcohol24h: previa?.consumioAlcohol24h ?? null,
        consumioSustancias24h: previa?.consumioSustancias24h ?? null,
        estadoDeclaracion: previa?.estadoDeclaracion ?? ("PENDIENTE" as const),
        declaradoPorPersonal: previa?.declaradoPorPersonal ?? null,
      };
      const nueva: Salud = { ...limpiar(aFormulario(SALUD_VACIA, datos)), ...constancia, ...declaracion };
      saludes.set(ins.id, nueva);
      fichas.set(ins.id, { ...ficha, saludRegistrada: true });
      return structuredClone(nueva);
    },
    // Los datos de la demostración se pierden al recargar, por eso no se controla cuánto vale la declaración.
    async declararConsumo(ins, { alcohol, sustancias }) {
      exigirActiva(ins);
      const previa = saludes.get(ins.id);
      if (!previa) throw new ApiError("Primero guarda los datos de salud", 404);
      const nueva: Salud = {
        ...previa,
        consumioAlcohol24h: alcohol,
        consumioSustancias24h: sustancias,
        estadoDeclaracion: alcohol || sustancias ? "NO_ADMITIDO" : "ADMITIDO",
      };
      saludes.set(ins.id, nueva);
      return structuredClone(nueva);
    },
    async eliminarSalud(ins) {
      if (inscripcionActiva(ins) && saludes.get(ins.id)?.estadoDeclaracion === "NO_ADMITIDO") {
        throw new ApiError("Los datos de salud se pueden borrar 24 horas después de declarar consumo", 409);
      }
      saludes.delete(ins.id);
      fichas.set(ins.id, { ...exigirFicha(ins), saludRegistrada: false });
    },
  };
}

export const fichaService: FichaService = usaBackend ? httpFichaService : crearFichaDemo();

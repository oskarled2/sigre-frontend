// Preinscripción por enlace, con la API real o en memoria para la demostración.

import { ApiError, apiFetch, usaBackend } from "./http";
import { cursosService, type CursosService } from "./cursosService";
import type { CuentaConClave } from "./cuentasService";
import { autorizacionDatosDemo } from "../mocks/preinscripcion";
import { arlVacia, nombreCompleto, type Arl, type Pagina } from "../models/cuenta";
import { admiteInscripcion } from "../models/curso";
import { todayISO } from "../lib/dates";
import { requiereARL } from "../models/reglas";
import { limpiar, type TextoAutorizacion } from "../models/ficha";
import type {
  CursoAbierto,
  EstadoPreinscripcion,
  Preinscripcion,
  PreinscripcionRequest,
} from "../models/preinscripcion";

export interface FiltroPreinscripciones {
  estado: EstadoPreinscripcion;
  buscar: string;
  pagina: number;
  tamano: number;
}

export interface Aprobacion {
  idInscripcion: number;
  /** null si la persona ya tenía cuenta. */
  cuentaNueva: CuentaConClave | null;
}

export interface PreinscripcionService {
  cursosAbiertos(): Promise<CursoAbierto[]>;
  autorizacion(): Promise<TextoAutorizacion>;
  enviar(datos: PreinscripcionRequest): Promise<void>;
  buscar(filtro: FiltroPreinscripciones): Promise<Pagina<Preinscripcion>>;
  /** arl: cobertura comprobada; null o vacía para no cambiarla. */
  aprobar(id: number, arl: Arl | null): Promise<Aprobacion>;
  rechazar(id: number, motivo: string): Promise<void>;
}

const post = (cuerpo: unknown): RequestInit => ({ method: "POST", body: JSON.stringify(cuerpo) });

export const httpPreinscripcionService: PreinscripcionService = {
  cursosAbiertos: () => apiFetch("/api/publico/cursos"),
  autorizacion: () => apiFetch("/api/publico/autorizacion-datos"),
  enviar: (datos) => apiFetch("/api/publico/preinscripciones", post({ ...datos, datos: limpiar(datos.datos) })),
  buscar: ({ estado, buscar, pagina, tamano }) =>
    apiFetch(
      `/api/preinscripciones?${new URLSearchParams({ estado, buscar, pagina: String(pagina), tamano: String(tamano) })}`,
    ),
  aprobar: (id, arl) => apiFetch(`/api/preinscripciones/${id}/aprobar`, post(arl && !arlVacia(arl) ? { arl } : {})),
  rechazar: (id, motivo) => apiFetch(`/api/preinscripciones/${id}/rechazar`, post({ motivo })),
};

/** En la demostración aprobar solo cambia el estado: las cuentas y los inscritos de ejemplo no se modifican. */
export function crearPreinscripcionDemo(cursos: Pick<CursosService, "listarCursos">): PreinscripcionService {
  const solicitudes: Preinscripcion[] = [];

  const abiertos = async () => (await cursos.listarCursos()).filter((c) => admiteInscripcion({ ...c, aforoDisponible: 1 }));

  const revisar = (id: number, cambio: Partial<Preinscripcion>) => {
    const solicitud = solicitudes.find((s) => s.id === id);
    if (solicitud?.estado !== "PENDIENTE") throw new ApiError("Esta preinscripción ya fue revisada", 409);
    Object.assign(solicitud, cambio, { datos: null, fechaRevision: todayISO() });
  };

  return {
    async cursosAbiertos() {
      return (await abiertos())
        .sort((a, b) => a.fechaInicio.localeCompare(b.fechaInicio))
        .map((c) => ({
          id: c.id,
          nombreCurso: c.nombreCurso,
          duracionHoras: c.duracionHoras,
          fechaInicio: c.fechaInicio,
          fechaFin: c.fechaFin,
          lugar: c.lugar,
          conCupo: c.aforoDisponible > 0,
        }));
    },
    async autorizacion() {
      return autorizacionDatosDemo;
    },
    async enviar({ idCurso, datos, autoriza: _, versionAutorizacion: __, ...persona }) {
      const curso = (await abiertos()).find((c) => c.id === idCurso);
      if (!curso) throw new ApiError("El curso ya no recibe inscripciones. Elige otro", 409);
      if (curso.aforoDisponible <= 0) throw new ApiError("El curso ya no tiene cupos. Elige otro", 409);
      const numeroDocumento = persona.numeroDocumento.toUpperCase().replace(/[^A-Z0-9]/g, "");
      const repetida = solicitudes.some(
        (s) => s.idCurso === idCurso && s.numeroDocumento === numeroDocumento && s.estado === "PENDIENTE",
      );
      if (repetida) return;
      solicitudes.push({
        ...persona,
        numeroDocumento,
        id: solicitudes.length + 1,
        idCurso,
        nombreCurso: curso.nombreCurso,
        fechaInicioCurso: curso.fechaInicio,
        requiereArl: requiereARL(curso),
        telefono: datos.telefono,
        datos: { ...datos },
        fechaSolicitud: todayISO(),
        estado: "PENDIENTE",
        motivoRechazo: null,
        fechaRevision: null,
        cuentaExistente: null,
      });
    },
    async buscar({ estado, buscar, pagina, tamano }) {
      const texto = buscar.trim().toLowerCase();
      const todas = solicitudes.filter(
        (s) =>
          s.estado === estado &&
          `${nombreCompleto(s)}|${s.nombreCurso}|${s.numeroDocumento}`.toLowerCase().includes(texto),
      );
      return {
        elementos: todas.slice(pagina * tamano, (pagina + 1) * tamano).map((s) => ({ ...s })),
        pagina,
        totalPaginas: Math.ceil(todas.length / tamano),
        total: todas.length,
      };
    },
    async aprobar(id) {
      revisar(id, { estado: "APROBADA" });
      return { idInscripcion: 0, cuentaNueva: null };
    },
    async rechazar(id, motivo) {
      revisar(id, { estado: "RECHAZADA", motivoRechazo: motivo });
    },
  };
}

export const preinscripcionService: PreinscripcionService = usaBackend
  ? httpPreinscripcionService
  : crearPreinscripcionDemo(cursosService);

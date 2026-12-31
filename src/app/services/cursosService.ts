// Servicio de cursos e inscripciones.
//
// Las pantallas solo conocen la interfaz CursosService. Hay dos implementaciones:
//  - httpCursosService: consume la API de sigre-modulo-cursos (Spring Boot + MySQL).
//  - crearServicioDemo(): guarda los datos en memoria y aplica las mismas reglas del backend.
// Se usa la primera si existe VITE_API_URL; si no, la segunda.

import { apiFetch, ApiError, usaBackend } from "./http";
import { inscripcionActiva, type CursoEvento, type CursoEventoRequest, type Inscripcion } from "../models/curso";
import {
  AFORO_MAXIMO_PISTA,
  NOTA_MINIMA_APROBACION,
  firmarCertificado,
  leerCodigoQR,
  motivoRechazoARL,
  notaDefinitiva,
  sumarMeses,
  validarNota,
  verificarIntegridad,
  vigenciaMeses,
  type AfiliacionARL,
  type ResultadoVerificacion,
} from "../models/reglas";
import {
  INSTITUCION_SIN_DATOS_LEGALES,
  programaDeCurso,
  type DatosDiploma,
  type DisenoDiploma,
} from "../models/diploma";
import type { CertificadoEmitido, FiltroCertificados } from "../models/certificado";
import { errorClase, type ClaseVirtual, type ClaseVirtualRequest } from "../models/clase";
import { todayISO } from "../lib/dates";
import {
  afiliacionesDemo,
  asistentesDemo,
  cursosDemo,
  evaluacionesDemo,
  inscripcionesDemo,
  instructoresDemo,
} from "../mocks/cursos";
import { clasesDemo } from "../mocks/clases";
import { nombreCompleto, type Cuenta, type Pagina } from "../models/cuenta";
import { cuentasService } from "./cuentasService";
import { fichaService, type FichaService } from "./fichaService";

export interface InstructorOpcion {
  id: number;
  nombre: string;
}

export interface CursosService {
  listarCursos(): Promise<CursoEvento[]>;
  crearCurso(datos: CursoEventoRequest): Promise<CursoEvento>;
  inscribir(idCurso: number, idUsuario: number): Promise<Inscripcion>;
  cancelarInscripcion(idInscripcion: number): Promise<Inscripcion>;
  inscripcionesDeUsuario(idUsuario: number): Promise<Inscripcion[]>;
  inscripcionesDeCurso(idCurso: number): Promise<Inscripcion[]>;
  listarInstructores(): Promise<InstructorOpcion[]>;

  /** RF-01: afiliación a ARL del usuario (null si no tiene). */
  afiliacionARL(idUsuario: number): Promise<AfiliacionARL | null>;
  /** RF-03: el instructor lee el QR del participante y queda registrada la asistencia. */
  registrarAsistenciaQR(codigo: string): Promise<Inscripcion>;
  /** Registra las notas; si aprueba, se emite el certificado con hash SHA-256. */
  calificar(idInscripcion: number, notaTeorica: number, notaPractica: number): Promise<Inscripcion>;
  /** Consulta pública: cualquier empresa puede comprobar un certificado con su número. */
  verificarCertificado(numero: string): Promise<ResultadoVerificacion>;

  /**
   * Certificados emitidos, del más reciente al más antiguo. El servidor sabe por la sesión qué puede ver cada
   * quien; `idInstructor` solo lo usa la demostración para mostrarle los de sus cursos.
   */
  certificados(filtro: FiltroCertificados, idInstructor?: number): Promise<Pagina<CertificadoEmitido>>;
  /** Datos para imprimir el diploma de una inscripción aprobada. */
  diploma(idInscripcion: number): Promise<DatosDiploma>;
  /** Elige el diseño de los diplomas del curso, también de los ya emitidos. */
  cambiarDisenoDiploma(idCurso: number, diseno: DisenoDiploma): Promise<CursoEvento>;

  clasesDeCurso(idCurso: number): Promise<ClaseVirtual[]>;
  /** Crea la clase o, si se indica idClase, la actualiza. */
  guardarClase(datos: ClaseVirtualRequest, idClase?: number): Promise<ClaseVirtual>;
  eliminarClase(idClase: number): Promise<void>;
}

// ---------------------------------------------------------------- API real

export const httpCursosService: CursosService = {
  listarCursos: () => apiFetch<CursoEvento[]>("/api/cursos"),

  crearCurso: (datos) => apiFetch<CursoEvento>("/api/cursos", { method: "POST", body: JSON.stringify(datos) }),

  inscribir: (idCurso, idUsuario) =>
    apiFetch<Inscripcion>(`/api/cursos/${idCurso}/inscripciones`, {
      method: "POST",
      body: JSON.stringify({ idUsuario }),
    }),

  cancelarInscripcion: (idInscripcion) =>
    apiFetch<Inscripcion>(`/api/inscripciones/${idInscripcion}/cancelar`, { method: "PATCH" }),

  inscripcionesDeUsuario: (idUsuario) => apiFetch<Inscripcion[]>(`/api/usuarios/${idUsuario}/inscripciones`),

  inscripcionesDeCurso: (idCurso) => apiFetch<Inscripcion[]>(`/api/cursos/${idCurso}/inscripciones`),

  // Solo los que el servidor acepta en un curso: cuenta activa y licencia vigente.
  listarInstructores: async () => {
    const cuentas: Cuenta[] = [];
    let totalPaginas = 1;
    for (let pagina = 0; pagina < totalPaginas; pagina++) {
      const r = await cuentasService.buscar({ rol: "INSTRUCTOR", activo: true, pagina, tamano: 100 });
      cuentas.push(...r.elementos);
      totalPaginas = r.totalPaginas;
    }
    return cuentas
      .filter((c) => c.idInstructor !== null && c.licencia !== null && c.licencia.vencimiento >= todayISO())
      .map((c) => ({ id: c.idInstructor!, nombre: nombreCompleto(c) }));
  },

  // Rutas propuestas para el backend (ver docs/backend/README.md).
  afiliacionARL: async (idUsuario) => {
    try {
      return await apiFetch<AfiliacionARL>(`/api/usuarios/${idUsuario}/arl`);
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) return null;
      throw e;
    }
  },

  registrarAsistenciaQR: (codigo) =>
    apiFetch<Inscripcion>("/api/asistencias", { method: "POST", body: JSON.stringify({ codigoQr: codigo }) }),

  calificar: (idInscripcion, notaTeorica, notaPractica) =>
    apiFetch<Inscripcion>(`/api/inscripciones/${idInscripcion}/evaluacion`, {
      method: "POST",
      body: JSON.stringify({ notaTeorica, notaPractica }),
    }),

  verificarCertificado: (numero) =>
    apiFetch<ResultadoVerificacion>(`/api/certificados/${encodeURIComponent(numero.trim())}/verificacion`),

  certificados: (filtro) => {
    const parametros = new URLSearchParams();
    for (const [clave, valor] of Object.entries(filtro)) {
      if (valor !== undefined && valor !== "") parametros.set(clave, String(valor));
    }
    return apiFetch<Pagina<CertificadoEmitido>>(`/api/certificados?${parametros}`);
  },

  diploma: (idInscripcion) => apiFetch<DatosDiploma>(`/api/inscripciones/${idInscripcion}/diploma`),

  cambiarDisenoDiploma: (idCurso, disenoDiploma) =>
    apiFetch<CursoEvento>(`/api/cursos/${idCurso}/diploma`, { method: "PATCH", body: JSON.stringify({ disenoDiploma }) }),

  clasesDeCurso: (idCurso) => apiFetch<ClaseVirtual[]>(`/api/cursos/${idCurso}/clases`),

  guardarClase: (datos, idClase) =>
    apiFetch<ClaseVirtual>(idClase ? `/api/clases/${idClase}` : `/api/cursos/${datos.idCurso}/clases`, {
      method: idClase ? "PUT" : "POST",
      body: JSON.stringify(datos),
    }),

  eliminarClase: (idClase) => apiFetch<void>(`/api/clases/${idClase}`, { method: "DELETE" }),
};

// ---------------------------------------------------------- Modo demostración

export function crearServicioDemo(fichas: Pick<FichaService, "obtenerSalud"> = fichaService): CursosService {
  let cursos = cursosDemo.map((c) => ({ ...c }));
  let inscripciones = inscripcionesDemo();
  let clases = clasesDemo();
  let siguienteClase = clases.length + 1;
  let siguienteCurso = Math.max(...cursos.map((c) => c.id)) + 1;
  let siguienteInscripcion = inscripciones.length + 1;
  let siguienteCertificado = 891; // el script SQL de ejemplo llega hasta el 000892
  const afiliaciones = afiliacionesDemo.map((a) => ({ ...a }));
  const arlDe = (idUsuario: number) => afiliaciones.find((a) => a.idUsuario === idUsuario) ?? null;

  // Certificado firmado para una inscripción aprobada.
  const emitirCertificado = (ins: Inscripcion, nota: number, fechaExpedicion: string) => {
    const curso = cursos.find((c) => c.id === ins.idCurso)!;
    const numero = `CERT-TSA-${fechaExpedicion.slice(0, 4)}-${String(++siguienteCertificado).padStart(6, "0")}`;
    return firmarCertificado({
      numero,
      fechaExpedicion,
      fechaVencimiento: sumarMeses(fechaExpedicion, vigenciaMeses(curso)),
      idInscripcion: ins.id,
      idUsuario: ins.idUsuario,
      nombreUsuario: ins.nombreUsuario,
      nombreCurso: ins.nombreCurso,
      duracionHoras: curso.duracionHoras,
      notaDefinitiva: nota,
    });
  };

  // Las evaluaciones de ejemplo se cargan al iniciar; los certificados se firman con SHA-256 (asíncrono).
  const listo = (async () => {
    for (const [id, asistencia, teorica, practica] of evaluacionesDemo) {
      const ins = inscripciones.find((i) => i.id === id);
      if (!ins) continue;
      const nota = notaDefinitiva(teorica, practica);
      const curso = cursos.find((c) => c.id === ins.idCurso)!;
      const certificado =
        nota >= NOTA_MINIMA_APROBACION ? await emitirCertificado(ins, nota, curso.fechaFin.slice(0, 10)) : null;
      Object.assign(ins, { asistencia, notaTeorica: teorica, notaPractica: practica, notaDefinitiva: nota, certificado });
    }
  })();

  const ocupados = (idCurso: number) =>
    inscripciones.filter((i) => i.idCurso === idCurso && inscripcionActiva(i)).length;

  const conAforo = (c: (typeof cursos)[number]): CursoEvento => {
    const inscritos = ocupados(c.id);
    return { ...c, inscritos, aforoDisponible: Math.max(0, c.cupoMaximo - inscritos) };
  };

  // Copias para que la interfaz no modifique el "servidor" por accidente.
  const copia = <T,>(v: T): T => structuredClone(v);

  return {
    async listarCursos() {
      return cursos.map(conAforo);
    },

    async crearCurso(datos) {
      if (new Date(datos.fechaInicio) <= new Date()) {
        throw new ApiError("La fecha de inicio debe ser posterior a la fecha actual", 400);
      }
      if (datos.fechaFin <= datos.fechaInicio) {
        throw new ApiError("La fecha de fin debe ser posterior a la fecha de inicio", 400);
      }
      if (datos.cupoMaximo < 1 || datos.cupoMaximo > AFORO_MAXIMO_PISTA) {
        throw new ApiError(`El cupo debe estar entre 1 y ${AFORO_MAXIMO_PISTA} personas por pista`, 400);
      }
      const instructor = instructoresDemo.find((i) => i.id === datos.idInstructor);
      if (!instructor) throw new ApiError("No existe el instructor indicado", 404);
      const nuevo = {
        ...datos,
        id: siguienteCurso++,
        estado: "PROGRAMADO" as const,
        nombreInstructor: instructor.nombre,
      };
      cursos = [...cursos, nuevo];
      return conAforo(nuevo);
    },

    async inscribir(idCurso, idUsuario) {
      const curso = cursos.find((c) => c.id === idCurso);
      if (!curso) throw new ApiError("No existe el curso indicado", 404);
      if (curso.estado !== "PROGRAMADO" || new Date(curso.fechaInicio) <= new Date()) {
        throw new ApiError("El curso no admite inscripciones: no está programado o ya inició", 409);
      }
      if (inscripciones.some((i) => i.idCurso === idCurso && i.idUsuario === idUsuario && inscripcionActiva(i))) {
        throw new ApiError("El participante ya está inscrito en este curso", 409);
      }
      if (ocupados(idCurso) >= curso.cupoMaximo) {
        throw new ApiError("El curso no tiene cupos disponibles", 409);
      }
      const rechazoARL = motivoRechazoARL(arlDe(idUsuario), conAforo(curso));
      if (rechazoARL) throw new ApiError(rechazoARL, 422);
      const usuario = asistentesDemo.find((u) => u.id === idUsuario) ?? {
        id: idUsuario,
        nombre: `Usuario ${idUsuario}`,
        correo: "",
      };
      const nueva: Inscripcion = {
        id: siguienteInscripcion++,
        idUsuario,
        nombreUsuario: usuario.nombre,
        correoUsuario: usuario.correo,
        idCurso,
        nombreCurso: curso.nombreCurso,
        lugarCurso: curso.lugar,
        fechaInicioCurso: curso.fechaInicio,
        fechaInscripcion: new Date().toISOString().slice(0, 19),
        estado: "PENDIENTE",
      };
      inscripciones = [...inscripciones, nueva];
      return copia(nueva);
    },

    async cancelarInscripcion(idInscripcion) {
      const actual = inscripciones.find((i) => i.id === idInscripcion);
      if (!actual) throw new ApiError("No existe la inscripción indicada", 404);
      if (actual.estado === "CANCELADO") throw new ApiError("La inscripción ya está cancelada", 409);
      const horasParaIniciar = (new Date(actual.fechaInicioCurso).getTime() - Date.now()) / 3_600_000;
      if (horasParaIniciar < 24) {
        throw new ApiError("No se puede cancelar a menos de 24 horas del inicio del curso", 409);
      }
      const cancelada = { ...actual, estado: "CANCELADO" as const };
      inscripciones = inscripciones.map((i) => (i.id === idInscripcion ? cancelada : i));
      return copia(cancelada);
    },

    async inscripcionesDeUsuario(idUsuario) {
      await listo;
      return copia(inscripciones.filter((i) => i.idUsuario === idUsuario));
    },

    async inscripcionesDeCurso(idCurso) {
      await listo;
      return copia(inscripciones.filter((i) => i.idCurso === idCurso));
    },

    async listarInstructores() {
      return copia(instructoresDemo);
    },

    async afiliacionARL(idUsuario) {
      return copia(arlDe(idUsuario));
    },

    async registrarAsistenciaQR(codigo) {
      await listo;
      const leido = leerCodigoQR(codigo);
      if (!leido) throw new ApiError("El código no es un QR de SIGRE", 400);
      const ins = inscripciones.find((i) => i.id === leido.idInscripcion);
      if (!ins || ins.idUsuario !== leido.idUsuario) throw new ApiError("No existe la inscripción del código", 404);
      if (ins.estado === "CANCELADO") throw new ApiError("La inscripción está cancelada", 409);
      const curso = cursos.find((c) => c.id === ins.idCurso)!;
      if (curso.estado !== "EN_CURSO") throw new ApiError("Solo se registra asistencia mientras el curso está en curso", 409);
      if (ins.asistencia) throw new ApiError(`La asistencia de ${ins.nombreUsuario} ya estaba registrada`, 409);
      // La demostración solo detiene a quien declaró consumo; el servidor también exige la declaración del día.
      if ((await fichas.obtenerSalud(ins))?.estadoDeclaracion === "NO_ADMITIDO") {
        throw new ApiError(
          "Antes de ingresar, el participante debe completar su declaración de hoy en la aplicación o pasar por administración",
          409,
        );
      }
      ins.asistencia = new Date().toISOString().slice(0, 19);
      return copia(ins);
    },

    async calificar(idInscripcion, teorica, practica) {
      await listo;
      const ins = inscripciones.find((i) => i.id === idInscripcion);
      if (!ins) throw new ApiError("No existe la inscripción indicada", 404);
      const error = validarNota("teórica", teorica) ?? validarNota("práctica", practica);
      if (error) throw new ApiError(error, 400);
      if (!ins.asistencia) throw new ApiError("No se puede calificar a quien no tiene asistencia registrada", 422);
      if (ins.notaDefinitiva != null) throw new ApiError("Esta inscripción ya fue calificada", 409);
      const nota = notaDefinitiva(teorica, practica);
      const aprobado = nota >= NOTA_MINIMA_APROBACION;
      Object.assign(ins, {
        notaTeorica: teorica,
        notaPractica: practica,
        notaDefinitiva: nota,
        estado: aprobado ? "APROBADO" : "NO_APROBADO",
        certificado: aprobado ? await emitirCertificado(ins, nota, todayISO()) : null,
      });
      return copia(ins);
    },

    async verificarCertificado(numero) {
      await listo;
      const buscado = numero.trim().toUpperCase();
      const certificado = inscripciones.find((i) => i.certificado?.numero === buscado)?.certificado;
      if (!certificado) throw new ApiError("No existe un certificado con ese número", 404);
      return {
        certificado: copia(certificado),
        integro: await verificarIntegridad(certificado),
        vigente: certificado.fechaVencimiento >= todayISO(),
      };
    },

    async certificados({ buscar = "", vigente, pagina = 0, tamano = 20 }, idInstructor) {
      await listo;
      const texto = buscar.trim().toLowerCase();
      const lista: CertificadoEmitido[] = [];
      for (const { idCurso, certificado: c } of inscripciones) {
        const curso = cursos.find((x) => x.id === idCurso)!;
        if (!c || (idInstructor !== undefined && curso.idInstructor !== idInstructor)) continue;
        const estaVigente = c.fechaVencimiento >= todayISO();
        if (vigente !== undefined && vigente !== estaVigente) continue;
        if (![c.nombreUsuario, c.nombreCurso, c.numero].some((v) => v.toLowerCase().includes(texto))) continue;
        lista.push({
          numero: c.numero,
          idInscripcion: c.idInscripcion,
          nombreUsuario: c.nombreUsuario,
          nombreCurso: c.nombreCurso,
          nombreInstructor: curso.nombreInstructor,
          notaDefinitiva: c.notaDefinitiva,
          fechaExpedicion: c.fechaExpedicion,
          fechaVencimiento: c.fechaVencimiento,
          vigente: estaVigente,
          integro: await verificarIntegridad(c),
        });
      }
      lista.sort((a, b) => b.fechaExpedicion.localeCompare(a.fechaExpedicion));
      return {
        elementos: lista.slice(pagina * tamano, (pagina + 1) * tamano),
        pagina,
        totalPaginas: Math.ceil(lista.length / tamano),
        total: lista.length,
      };
    },

    async diploma(idInscripcion) {
      await listo;
      const ins = inscripciones.find((i) => i.id === idInscripcion);
      if (!ins?.certificado) throw new ApiError("Esta inscripción no tiene certificado", 404);
      const { certificado } = ins;
      const curso = cursos.find((c) => c.id === ins.idCurso)!;
      return {
        diseno: curso.disenoDiploma ?? "ECM",
        numero: certificado.numero,
        nombreParticipante: certificado.nombreUsuario,
        nombreCurso: certificado.nombreCurso,
        ...programaDeCurso(certificado.nombreCurso),
        duracionHoras: certificado.duracionHoras,
        fechaInicio: curso.fechaInicio.slice(0, 10),
        fechaFin: curso.fechaFin.slice(0, 10),
        fechaExpedicion: certificado.fechaExpedicion,
        arl: arlDe(ins.idUsuario)?.nombreArl,
        entrenador: curso.nombreInstructor,
        institucion: INSTITUCION_SIN_DATOS_LEGALES,
      };
    },

    async cambiarDisenoDiploma(idCurso, disenoDiploma) {
      const curso = cursos.find((c) => c.id === idCurso);
      if (!curso) throw new ApiError("No existe el curso indicado", 404);
      curso.disenoDiploma = disenoDiploma;
      return conAforo(curso);
    },

    async clasesDeCurso(idCurso) {
      return copia(clases.filter((c) => c.idCurso === idCurso));
    },

    async guardarClase(datos, idClase) {
      const curso = cursos.find((c) => c.id === datos.idCurso);
      if (!curso) throw new ApiError("No existe el curso indicado", 404);
      if (idClase && !clases.some((c) => c.id === idClase)) throw new ApiError("No existe la clase indicada", 404);
      const error = errorClase(datos, conAforo(curso));
      if (error) throw new ApiError(error, 400);
      const clase = copia({ ...datos, id: idClase ?? siguienteClase++ });
      clases = [...clases.filter((c) => c.id !== clase.id), clase];
      return copia(clase);
    },

    async eliminarClase(idClase) {
      if (!clases.some((c) => c.id === idClase)) throw new ApiError("No existe la clase indicada", 404);
      clases = clases.filter((c) => c.id !== idClase);
    },
  };
}

export const cursosService: CursosService = usaBackend ? httpCursosService : crearServicioDemo();

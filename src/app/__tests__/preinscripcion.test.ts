import { afterEach, describe, expect, it, vi } from "vitest";
import { todayISO } from "../lib/dates";
import { ARL_VACIA, type Arl } from "../models/cuenta";
import type { CursoEvento } from "../models/curso";
import { FICHA_VACIA } from "../models/ficha";
import {
  arlInicial,
  cursoDelEnlace,
  enlaceInscripcion,
  errorAprobacion,
  type Preinscripcion,
  type PreinscripcionRequest,
} from "../models/preinscripcion";
import { crearPreinscripcionDemo, httpPreinscripcionService } from "../services/preinscripcionService";

const ARL: Arl = { nombre: "ARL", nivelRiesgo: "V", inicio: "2026-01-01", fin: "2099-01-01" };
const solicitud = (cambio: Partial<Preinscripcion> = {}) =>
  ({ requiereArl: true, cuentaExistente: null, datos: { arl: "Mi ARL" }, ...cambio }) as Preinscripcion;
const cuentaExistente = { nombre: "Ana", correo: "ana@x.co" };

describe("enlace de inscripción", () => {
  it("reconoce el curso del enlace", () => {
    expect(cursoDelEnlace("")).toBeNull();
    expect(cursoDelEnlace("?otro=1")).toBeNull();
    expect(cursoDelEnlace("?inscripcion")).toBe("todos");
    expect(cursoDelEnlace("?inscripcion=7")).toBe(7);
    expect(cursoDelEnlace("?inscripcion=abc")).toBe("todos");
  });

  it("el enlace que se comparte lleva al mismo curso", () => {
    const enlace = enlaceInscripcion("https://sigre.test/", 7);
    expect(cursoDelEnlace(new URL(enlace).search)).toBe(7);
    expect(cursoDelEnlace(new URL(enlaceInscripcion("https://sigre.test/", null)).search)).toBe("todos");
  });
});

describe("aprobar una preinscripción", () => {
  it("exige ARL nivel V completa solo en los cursos que la piden", () => {
    expect(errorAprobacion(solicitud({ requiereArl: false }), ARL_VACIA)).toBeNull();
    expect(errorAprobacion(solicitud(), ARL_VACIA)).toMatch(/Completa/);
    expect(errorAprobacion(solicitud(), { ...ARL, nivelRiesgo: "IV" })).toMatch(/nivel V/);
    expect(errorAprobacion(solicitud(), { ...ARL, fin: "2025-01-01" })).toMatch(/terminar antes/);
    expect(errorAprobacion(solicitud(), ARL)).toBeNull();
  });

  it("con cuenta se puede usar la ARL guardada", () => {
    expect(arlInicial(solicitud()).nombre).toBe("Mi ARL");
    const conCuenta = solicitud({ cuentaExistente });
    expect(arlInicial(conCuenta)).toEqual(ARL_VACIA);
    expect(errorAprobacion(conCuenta, ARL_VACIA)).toBeNull();
    expect(errorAprobacion(conCuenta, { ...ARL_VACIA, nombre: "ARL" })).toMatch(/Completa/);
  });
});

const futuro = (id: number, cambio: Partial<CursoEvento> = {}) =>
  ({
    id,
    nombreCurso: `Curso ${id}`,
    estado: "PROGRAMADO",
    fechaInicio: `2099-01-0${id}T08:00:00`,
    fechaFin: "2099-01-09T17:00:00",
    lugar: "Pista",
    aforoDisponible: 5,
    ...cambio,
  }) as CursoEvento;

const envio = (cambio: Partial<PreinscripcionRequest> = {}): PreinscripcionRequest => ({
  idCurso: 1,
  tipoDocumento: "CC",
  numeroDocumento: "1.000.000.050",
  nombre: "Ana",
  apellido: "Ruiz",
  correo: "ana@x.co",
  datos: { ...FICHA_VACIA, telefono: "3000000000" },
  autoriza: true,
  versionAutorizacion: "demo",
  ...cambio,
});
const FILTRO = { estado: "PENDIENTE" as const, buscar: "", pagina: 0, tamano: 10 };

describe("preinscripción (modo demostración)", () => {
  const crear = () =>
    crearPreinscripcionDemo({
      listarCursos: async () => [
        futuro(2, { aforoDisponible: 0 }),
        futuro(1),
        futuro(3, { estado: "CANCELADO" }),
      ],
    });

  it("solo ofrece cursos abiertos y rechaza los que no tienen cupo", async () => {
    const s = crear();
    expect((await s.cursosAbiertos()).map((c) => [c.id, c.conCupo])).toEqual([[1, true], [2, false]]);
    await expect(s.enviar(envio({ idCurso: 2 }))).rejects.toThrow("cupos");
    await expect(s.enviar(envio({ idCurso: 3 }))).rejects.toThrow("inscripciones");
  });

  it("no repite la solicitud, y al revisarla borra los datos de la ficha", async () => {
    const s = crear();
    await s.enviar(envio());
    await s.enviar(envio({ numeroDocumento: "1000000050", correo: "otro@x.co" }));
    const { elementos, total } = await s.buscar({ ...FILTRO, buscar: "ana ruiz" });
    expect(total).toBe(1);
    expect(elementos[0]).toMatchObject({ correo: "ana@x.co", fechaSolicitud: todayISO() });
    await s.rechazar(elementos[0].id, "Faltan datos");
    await expect(s.aprobar(elementos[0].id, null)).rejects.toThrow("revisada");
    expect((await s.buscar(FILTRO)).total).toBe(0);
    const [rechazada] = (await s.buscar({ ...FILTRO, estado: "RECHAZADA" })).elementos;
    expect(rechazada).toMatchObject({ motivoRechazo: "Faltan datos", datos: null });
  });
});

describe("preinscripción (API)", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("envía null en los campos vacíos y la ARL solo si se escribió", async () => {
    const pedir = vi.fn(async () => new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", pedir);
    const cuerpo = (n: number) => JSON.parse((pedir.mock.calls[n] as unknown as [string, RequestInit])[1].body as string);
    await httpPreinscripcionService.enviar(envio());
    expect(cuerpo(0).datos).toMatchObject({ telefono: "3000000000", empresa: null, regimen: null });
    await httpPreinscripcionService.aprobar(4, ARL_VACIA);
    await httpPreinscripcionService.aprobar(4, null);
    await httpPreinscripcionService.aprobar(4, ARL);
    expect([cuerpo(1), cuerpo(2), cuerpo(3)]).toEqual([{}, {}, { arl: ARL }]);
  });
});

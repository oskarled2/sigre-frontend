import { describe, expect, it } from "vitest";
import type { Inscripcion } from "../models/curso";
import {
  FICHA_VACIA,
  SALUD_VACIA,
  aFormulario,
  muestraDeclaracion,
  errorFicha,
  errorSalud,
  saludParaEnviar,
  type DatosFicha,
} from "../models/ficha";
import { crearFichaDemo } from "../services/fichaService";
import { crearServicioDemo } from "../services/cursosService";
import { codigoQR } from "../models/reglas";

const HOY = "2026-12-30";
const FICHA: DatosFicha = {
  ...FICHA_VACIA,
  fechaNacimiento: "1990-05-10",
  telefono: "+57 300 000 0000",
  cargo: "Auxiliar",
  nivelEducativo: "Técnico",
  leeYEscribe: true,
  regimen: "CONTRIBUTIVO",
  arl: "ARL",
  eps: "EPS",
  contactoEmergencia: "Contacto",
  telefonoEmergencia: "3010000000",
};
const ins = (cambio: Partial<Inscripcion> = {}) =>
  ({ id: 1, nombreCurso: "Trabajo en Alturas", estado: "PENDIENTE", ...cambio }) as Inscripcion;

describe("datos de la ficha", () => {
  it("acepta una ficha completa con los campos opcionales vacíos", () => {
    expect(errorFicha(FICHA, HOY)).toBeNull();
  });

  it.each([
    [{ fechaNacimiento: "" }, "fecha de nacimiento"],
    [{ fechaNacimiento: HOY }, "anterior a hoy"],
    [{ telefono: "123" }, "teléfono"],
    [{ telefono: "+12345678901234567890" }, "teléfono"],
    [{ cargo: "   " }, "cargo"],
    [{ leeYEscribe: null }, "leer y escribir"],
    [{ regimen: "" as const }, "régimen"],
    [{ telefonoEmergencia: "abc" }, "emergencia"],
  ])("rechaza %o", (cambio, texto) => {
    expect(errorFicha({ ...FICHA, ...cambio }, HOY)).toContain(texto);
  });

  it("no inventa respuestas al cargar datos incompletos ni copia campos ajenos al formulario", () => {
    const form = aFormulario(SALUD_VACIA, { tieneAlergias: false, alergias: null, otro: 1 } as object);
    expect(form).toEqual({ ...SALUD_VACIA, tieneAlergias: false });
  });
});

describe("datos de salud", () => {
  it("pide el detalle solo cuando la respuesta es sí", () => {
    expect(errorSalud(SALUD_VACIA)).toBeNull();
    expect(errorSalud({ ...SALUD_VACIA, tieneAlergias: true, alergias: " " })).toMatch(/alergias/);
    expect(errorSalud({ ...SALUD_VACIA, tomaMedicamentos: true })).toMatch(/medicamentos/);
  });

  it("no envía el detalle que quedó escrito al cambiar la respuesta a no", () => {
    const datos = saludParaEnviar({ ...SALUD_VACIA, tieneAlergias: false, alergias: "Penicilina" });
    expect(datos.alergias).toBeNull();
    expect(datos.tieneAlergias).toBe(false);
  });
});

describe("servicio de la ficha (modo demostración)", () => {
  it("exige la ficha y la autorización antes de guardar salud, y permite retirarla", async () => {
    const s = crearFichaDemo();
    expect(await s.obtener(ins())).toBeNull();
    await expect(s.guardarSalud(ins(), { autoriza: true })).rejects.toThrow("datos generales");
    await s.guardar(ins(), FICHA);
    await expect(s.guardarSalud(ins(), { grupoSanguineo: "O" })).rejects.toThrow("autorización");
    await s.guardarSalud(ins(), { autoriza: true, grupoSanguineo: "O" });
    expect((await s.obtener(ins()))!.saludRegistrada).toBe(true);
    // Retirarla también funciona con la inscripción cancelada
    await s.eliminarSalud(ins({ estado: "CANCELADO" }));
    expect(await s.obtenerSalud(ins())).toBeNull();
    expect((await s.obtener(ins()))!.saludRegistrada).toBe(false);
  });

  it("corregir datos conserva la autorización original", async () => {
    const s = crearFichaDemo();
    await s.guardar(ins(), FICHA);
    await s.guardarSalud(ins(), { autoriza: true, fechaFirma: "2026-01-15", grupoSanguineo: "O" });
    const corregida = await s.guardarSalud(ins(), { grupoSanguineo: "A" });
    expect(corregida).toMatchObject({
      grupoSanguineo: "A",
      medioAutorizacion: "FORMATO_FIRMADO",
      fechaAutorizacion: "2026-01-15",
    });
  });

  it("quien declara consumo no se admite, y guardar la ficha no cambia su declaración", async () => {
    const fichas = crearFichaDemo();
    const cursos = crearServicioDemo(fichas);
    const enCurso = (await cursos.listarCursos()).find((c) => c.estado === "EN_CURSO")!;
    const inscrito = (await cursos.inscripcionesDeCurso(enCurso.id)).find((i) => !i.asistencia)!;
    await expect(fichas.declararConsumo(inscrito, { alcohol: true, sustancias: false })).rejects.toThrow("salud");
    await fichas.guardar(inscrito, FICHA);
    expect((await fichas.guardarSalud(inscrito, { autoriza: true })).estadoDeclaracion).toBe("PENDIENTE");

    await fichas.declararConsumo(inscrito, { alcohol: true, sustancias: false });
    expect((await fichas.guardarSalud(inscrito, { grupoSanguineo: "A" })).estadoDeclaracion).toBe("NO_ADMITIDO");
    await fichas.guardar(inscrito, FICHA);
    expect((await fichas.obtenerSalud(inscrito))!.estadoDeclaracion).toBe("NO_ADMITIDO");
    await expect(fichas.eliminarSalud(inscrito)).rejects.toThrow("24 horas");
    const rechazo = await cursos.registrarAsistenciaQR(codigoQR(inscrito)).catch((e: Error) => e.message);
    expect(rechazo).toMatch(/administración/);
    expect(rechazo).not.toMatch(/consum|alcohol|sustancia|salud/i);

    await fichas.declararConsumo(inscrito, { alcohol: false, sustancias: false });
    expect((await cursos.registrarAsistenciaQR(codigoQR(inscrito))).asistencia).toBeTruthy();
  });

  it("después de ingresar solo se corrige la declaración de hoy, y no si ya hay notas", () => {
    const asistencia = "2026-12-30T08:00:00";
    expect(muestraDeclaracion({}, "PENDIENTE")).toBe(true);
    expect(muestraDeclaracion({ asistencia }, "PENDIENTE")).toBe(false);
    expect(muestraDeclaracion({ asistencia }, "ADMITIDO")).toBe(true);
    expect(muestraDeclaracion({ asistencia, notaDefinitiva: 9 }, "ADMITIDO")).toBe(false);
  });

  it("los documentos dependen del curso y una inscripción cancelada no se cambia", async () => {
    const s = crearFichaDemo();
    expect((await s.guardar(ins(), FICHA)).requisitos).toHaveLength(7);
    expect((await s.guardar(ins({ id: 2, nombreCurso: "Riesgo Eléctrico" }), FICHA)).requisitos).toEqual([]);
    const marcada = await s.marcarRequisitos(ins(), ["LECTOESCRITURA"]);
    expect(marcada.requisitos.filter((r) => r.entregado).map((r) => r.codigo)).toEqual(["LECTOESCRITURA"]);
    await expect(s.guardar(ins({ estado: "CANCELADO" }), FICHA)).rejects.toThrow("cancelada");
  });
});

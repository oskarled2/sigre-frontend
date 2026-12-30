import { beforeEach, describe, expect, it } from "vitest";
import { enlaceValido, estadoClase, normalizarEnlace, plataforma, superaMeetGratis } from "../models/clase";
import { crearServicioDemo, type CursosService } from "../services/cursosService";

describe("reglas de clases virtuales", () => {
  const clase = { inicio: "2026-06-15T08:00:00", fin: "2026-06-15T10:00:00" };

  it("abre 15 minutos antes y cierra al terminar", () => {
    expect(estadoClase(clase, new Date("2026-06-15T07:44:59"))).toBe("PROXIMA");
    expect(estadoClase(clase, new Date("2026-06-15T07:45:00"))).toBe("DISPONIBLE");
    expect(estadoClase(clase, new Date("2026-06-15T09:59:59"))).toBe("DISPONIBLE");
    expect(estadoClase(clase, new Date("2026-06-15T10:00:00"))).toBe("FINALIZADA");
  });

  it("solo acepta enlaces https", () => {
    expect(enlaceValido("https://meet.google.com/abc")).toBe(true);
    expect(enlaceValido("http://meet.google.com/abc")).toBe(false);
    expect(enlaceValido("javascript:alert(1)")).toBe(false);
    expect(enlaceValido("meet")).toBe(false);
  });

  it("reconoce la plataforma por el dominio real", () => {
    expect(plataforma("https://meet.google.com/abc")).toBe("Google Meet");
    expect(plataforma("https://us02web.zoom.us/j/1")).toBe("Zoom");
    expect(plataforma("https://falsozoom.us/j/1")).toBe("Enlace externo");
  });

  it("completa el enlace copiado de Meet sin aceptar enlaces inseguros", () => {
    expect(normalizarEnlace(" meet.google.com/abc-defg-hij ")).toBe("https://meet.google.com/abc-defg-hij");
    expect(normalizarEnlace("https://zoom.us/j/1")).toBe("https://zoom.us/j/1");
    expect(enlaceValido(normalizarEnlace("http://zoom.us/j/1"))).toBe(false);
    expect(enlaceValido(normalizarEnlace("javascript:alert(1)"))).toBe(false);
  });

  it("avisa cuando la clase pasa de los 60 minutos de Meet gratis", () => {
    expect(superaMeetGratis("2026-06-15T18:00:00", "2026-06-15T19:00:00")).toBe(false);
    expect(superaMeetGratis("2026-06-15T18:00:00", "2026-06-15T19:01:00")).toBe(true);
  });
});

describe("servicio de clases virtuales (modo demostración)", () => {
  let servicio: CursosService;
  beforeEach(() => {
    servicio = crearServicioDemo();
  });

  const datos = async (idCurso: number) => {
    const dia = (await servicio.listarCursos()).find((c) => c.id === idCurso)!.fechaInicio.slice(0, 10);
    return {
      idCurso,
      titulo: "Clase de prueba",
      inicio: `${dia}T18:00:00`,
      fin: `${dia}T19:00:00`,
      enlace: "https://meet.google.com/abc",
      materiales: [],
    };
  };

  it("crea, edita y elimina una clase", async () => {
    const creada = await servicio.guardarClase(await datos(2));
    expect(await servicio.clasesDeCurso(2)).toHaveLength(2);
    await servicio.guardarClase({ ...creada, titulo: "Otro título" }, creada.id);
    expect((await servicio.clasesDeCurso(2)).find((c) => c.id === creada.id)?.titulo).toBe("Otro título");
    await servicio.eliminarClase(creada.id);
    expect(await servicio.clasesDeCurso(2)).toHaveLength(1);
  });

  it("rechaza cursos presenciales, fechas fuera del curso y enlaces inseguros", async () => {
    await expect(servicio.guardarClase(await datos(6))).rejects.toThrow(/presencial/);
    const d = await datos(2);
    await expect(
      servicio.guardarClase({ ...d, inicio: "2099-01-01T08:00:00", fin: "2099-01-01T09:00:00" }),
    ).rejects.toThrow(/fechas del curso/);
    await expect(servicio.guardarClase({ ...d, enlace: "javascript:alert(1)" })).rejects.toThrow(/https/);
    await expect(servicio.guardarClase({ ...d, enlace: "https://meet.google.com/new" })).rejects.toThrow(/que creaste/);
  });
});

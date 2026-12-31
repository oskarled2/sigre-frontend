import { afterEach, describe, expect, it, vi } from "vitest";
import type { Inscripcion } from "../models/curso";
import { errorArchivo, estadoRequisito, permisosDocumento, tamanoLegible, type Documento, type Requisito } from "../models/documento";
import { FICHA_VACIA } from "../models/ficha";
import { crearFichaDemo, httpFichaService } from "../services/fichaService";

const ins = (cambio: Partial<Inscripcion> = {}) =>
  ({ id: 1, nombreCurso: "Trabajo en Alturas", estado: "PENDIENTE", ...cambio }) as Inscripcion;
const pdf = (texto = "contenido") => new File([texto], "x.pdf", { type: "application/pdf" });
const requisito = (estado: Documento["estado"] | null, cambio: Partial<Requisito> = {}): Requisito => ({
  codigo: "C",
  descripcion: "D",
  entregado: estado === "APROBADO",
  salud: false,
  documento: estado && { id: 1, tipo: "PDF", tamano: 1, fechaCarga: "2026-12-30", estado, motivo: null },
  ...cambio,
});
const PARTICIPANTE = { esPersonal: false, soloLectura: false, saludRegistrada: false };
const PERSONAL = { ...PARTICIPANTE, esPersonal: true };

afterEach(() => vi.unstubAllGlobals());

describe("reglas de los documentos", () => {
  it("solo acepta PDF y fotos de hasta 10 MB", () => {
    expect(errorArchivo(pdf())).toBeNull();
    expect(errorArchivo(new File(["x"], "x.docx", { type: "application/msword" }))).toMatch(/PDF/);
    expect(errorArchivo(pdf(""))).toMatch(/vacío/);
    expect(errorArchivo({ type: "image/png", size: 10 * 1024 * 1024 + 1 } as File)).toMatch(/10 MB/);
    expect(tamanoLegible(100)).toBe("1 KB");
    expect(tamanoLegible(2.5 * 1024 * 1024)).toBe("2,5 MB");
  });

  it("muestra en qué va cada documento", () => {
    expect(estadoRequisito(requisito(null)).texto).toBe("Pendiente");
    expect(estadoRequisito(requisito(null, { entregado: true })).texto).toBe("Recibido");
    expect(estadoRequisito(requisito("PENDIENTE")).texto).toBe("En revisión");
    expect(estadoRequisito(requisito("CORREGIR")).texto).toBe("Por corregir");
    expect(estadoRequisito(requisito("APROBADO")).texto).toBe("Recibido");
  });

  it("el participante no cambia lo ya recibido y no sube datos de salud sin autorización", () => {
    expect(permisosDocumento(requisito("PENDIENTE"), PARTICIPANTE)).toMatchObject({ subir: true, borrar: true, revisar: false });
    expect(permisosDocumento(requisito("APROBADO"), PARTICIPANTE)).toMatchObject({ subir: false, borrar: false });
    const medico = requisito(null, { salud: true });
    expect(permisosDocumento(medico, PARTICIPANTE)).toMatchObject({ subir: false, faltaAutorizacion: true });
    expect(permisosDocumento(medico, { ...PARTICIPANTE, saludRegistrada: true }).subir).toBe(true);
  });

  it("el personal revisa, y en una inscripción cancelada solo se borra", () => {
    expect(permisosDocumento(requisito("APROBADO"), PERSONAL)).toMatchObject({ subir: true, borrar: true, revisar: true });
    expect(permisosDocumento(requisito(null), PERSONAL).marcarEnPapel).toBe(true);
    expect(permisosDocumento(requisito("PENDIENTE"), PERSONAL).marcarEnPapel).toBe(false);
    expect(permisosDocumento(requisito("PENDIENTE"), { ...PERSONAL, soloLectura: true })).toEqual({
      subir: false,
      faltaAutorizacion: false,
      borrar: true,
      revisar: false,
      marcarEnPapel: false,
    });
  });
});

describe("documentos en la demostración", () => {
  const CEDULA = "DOCUMENTO_IDENTIDAD";
  const conFicha = async () => {
    const s = crearFichaDemo();
    await s.guardar(ins(), FICHA_VACIA);
    return s;
  };

  it("subir, pedir corregir, cambiar y aprobar", async () => {
    const s = await conFicha();
    const primero = (await s.subirDocumento(ins(), CEDULA, pdf(), false)).requisitos[0].documento!;
    expect(await s.documentosPendientes(0, 10)).toMatchObject({ total: 1, elementos: [{ pendientes: 1 }] });
    const corregir = (await s.revisarDocumento(ins(), CEDULA, primero.id, "Borrosa")).requisitos[0];
    expect(corregir).toMatchObject({ entregado: false, documento: { estado: "CORREGIR", motivo: "Borrosa" } });
    expect((await s.documentosPendientes(0, 10)).total).toBe(0);
    const segundo = (await s.subirDocumento(ins(), CEDULA, pdf("nuevo"), false)).requisitos[0].documento!;
    await expect(s.revisarDocumento(ins(), CEDULA, primero.id, null)).rejects.toThrow(/cambió/);
    expect((await s.revisarDocumento(ins(), CEDULA, segundo.id, null)).requisitos[0].entregado).toBe(true);
    expect((await s.descargarDocumento(ins(), CEDULA)).size).toBe(5);
    await expect(s.subirDocumento(ins(), CEDULA, pdf(), false)).rejects.toThrow(/ya recibió/);
  });

  it("retirar la autorización de salud borra el certificado médico", async () => {
    const s = await conFicha();
    const MEDICO = "APTITUD_MEDICA_ALTURAS";
    await expect(s.subirDocumento(ins(), MEDICO, pdf(), false)).rejects.toThrow(/Salud/);
    await s.guardarSalud(ins(), { autoriza: true });
    await s.subirDocumento(ins(), MEDICO, pdf(), false);
    await s.eliminarSalud(ins());
    await expect(s.descargarDocumento(ins(), MEDICO)).rejects.toThrow(/no se ha cargado/);
  });
});

describe("documentos con el backend", () => {
  it("envía el archivo sin fijar el tipo de contenido y lo descarga completo", async () => {
    const fetch = vi.fn().mockImplementation(async () => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetch);
    await httpFichaService.subirDocumento(ins(), "LECTOESCRITURA", pdf(), false);
    const [ruta, init] = fetch.mock.calls[0];
    expect(ruta).toMatch(/\/api\/inscripciones\/1\/ficha\/documentos\/LECTOESCRITURA$/);
    expect(init.method).toBe("POST");
    expect(init.headers["Content-Type"]).toBeUndefined();
    expect((init.body as FormData).get("archivo")).toBeInstanceOf(File);
    expect((await httpFichaService.descargarDocumento(ins(), "LECTOESCRITURA")).size).toBe(2);
  });
});

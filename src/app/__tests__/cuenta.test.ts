import { afterEach, describe, expect, it, vi } from "vitest";
import { aFormularioCuenta, cuentaParaEnviar, errorCambioClave, errorCuenta, type Cuenta } from "../models/cuenta";
import { cuentasService } from "../services/cuentasService";
import { httpCursosService } from "../services/cursosService";

const persona = { ...aFormularioCuenta(null), nombre: "Ana", apellido: "Ruiz", numeroDocumento: "1.000", correo: "ana@x.co" };
const arl = { nombre: "SURA", nivelRiesgo: "V", inicio: "2026-01-01", fin: "2026-12-31" };

afterEach(() => vi.unstubAllGlobals());

describe("formulario de cuentas", () => {
  it("exige los datos de la persona", () => {
    expect(errorCuenta(persona, "ASISTENTE", false)).toBeNull();
    expect(errorCuenta({ ...persona, nombre: " " }, "ASISTENTE", false)).toContain("nombre");
    expect(errorCuenta({ ...persona, numeroDocumento: ".-" }, "ASISTENTE", false)).toContain("documento");
    expect(errorCuenta({ ...persona, correo: "ana@x" }, "ASISTENTE", false)).toContain("correo");
  });

  it("la ARL va completa o no va, y la guardada no se borra", () => {
    expect(errorCuenta({ ...persona, arl }, "ASISTENTE", false)).toBeNull();
    expect(errorCuenta({ ...persona, arl: { ...arl, fin: "" } }, "ASISTENTE", false)).toContain("Completa");
    expect(errorCuenta({ ...persona, arl: { ...arl, fin: "2025-01-01" } }, "ASISTENTE", false)).toContain("terminar");
    expect(errorCuenta(persona, "ASISTENTE", true)).toContain("no se puede borrar");
    expect(cuentaParaEnviar(persona, "ASISTENTE")).not.toHaveProperty("arl");
    expect(cuentaParaEnviar({ ...persona, correo: " ana@x.co " }, "ASISTENTE").correo).toBe("ana@x.co");
    expect(cuentaParaEnviar({ ...persona, arl }, "ASISTENTE")).toMatchObject({ rol: "ASISTENTE", arl });
  });

  it("el instructor lleva licencia y no ARL", () => {
    expect(errorCuenta(persona, "INSTRUCTOR", false)).toContain("licencia");
    const licencia = { especialidad: "ALTURAS", numero: "1", vencimiento: "2027-01-01" };
    const envio = cuentaParaEnviar({ ...persona, licencia, arl }, "INSTRUCTOR");
    expect(envio.licencia).toEqual(licencia);
    expect(envio).not.toHaveProperty("arl");
  });

  it("revisa el cambio de contraseña", () => {
    expect(errorCambioClave("", "una-larga-1", "una-larga-1")).toContain("actual");
    expect(errorCambioClave("temporal-1", "corta", "corta")).toContain("10");
    expect(errorCambioClave("temporal-1", "temporal-1", "temporal-1")).toContain("distinta");
    expect(errorCambioClave("temporal-1", "una-larga-1", "una-larga-2")).toContain("coinciden");
    expect(errorCambioClave("temporal-1", "una-larga-1", "una-larga-1")).toBeNull();
  });
});

describe("servicio de cuentas", () => {
  const responder = (cuerpo: unknown) => {
    const fetch = vi.fn(async (_url: string, _init?: RequestInit) => new Response(JSON.stringify(cuerpo)));
    vi.stubGlobal("fetch", fetch);
    return fetch;
  };

  it("busca sin enviar los filtros vacíos y codifica el texto", async () => {
    const fetch = responder({ elementos: [], pagina: 0, totalPaginas: 0, total: 0 });
    await cuentasService.buscar({ rol: "ASISTENTE", buscar: "", pagina: 0 });
    expect(fetch.mock.lastCall![0]).toMatch(/\/api\/usuarios\?rol=ASISTENTE&pagina=0$/);
    await cuentasService.buscar({ rol: "ASISTENTE", buscar: "a&b", activo: false });
    expect(fetch.mock.lastCall![0]).toContain("buscar=a%26b&activo=false");
  });

  it("para un curso nuevo solo ofrece instructores con licencia vigente", async () => {
    const instructor = (id: number, vencimiento: string): Partial<Cuenta> => ({
      idInstructor: id, nombre: "Ana", apellido: `${id}`, licencia: { especialidad: "ALTURAS", numero: "1", vencimiento },
    });
    const paginas = [[instructor(7, "2999-01-01"), instructor(8, "2020-01-01")], [instructor(9, "2999-01-01")]];
    const fetch = vi.fn(async (url: string) => {
      const pagina = Number(new URL(url, "http://x").searchParams.get("pagina"));
      return new Response(JSON.stringify({ elementos: paginas[pagina], totalPaginas: 2 }));
    });
    vi.stubGlobal("fetch", fetch);
    expect((await httpCursosService.listarInstructores()).map((i) => i.id)).toEqual([7, 9]);
    expect(fetch.mock.calls.every(([url]) => url.includes("activo=true"))).toBe(true);
  });
});

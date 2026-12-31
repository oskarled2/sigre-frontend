import { afterEach, describe, expect, it, vi } from "vitest";
import { certificadosACsv, estadoCertificado, type CertificadoEmitido } from "../models/certificado";
import { crearServicioDemo, httpCursosService } from "../services/cursosService";

const certificado: CertificadoEmitido = {
  numero: "CERT-TSA-2026-000001",
  idInscripcion: 1,
  nombreUsuario: "Ana Muñoz",
  nombreCurso: 'Curso "A"; nivel 1',
  nombreInstructor: "Luis Ruiz",
  notaDefinitiva: 8.5,
  fechaExpedicion: "2026-01-10",
  fechaVencimiento: "2027-07-10",
  vigente: true,
  integro: true,
};

afterEach(() => vi.unstubAllGlobals());

describe("certificados emitidos", () => {
  it("lo alterado se avisa antes que la vigencia", () => {
    expect(estadoCertificado({ vigente: true, integro: true })).toBe("Vigente");
    expect(estadoCertificado({ vigente: false, integro: true })).toBe("Vencido");
    expect(estadoCertificado({ vigente: true, integro: false })).toBe("Alterado");
  });

  it("el CSV conserva tildes, comillas y separadores", () => {
    const [encabezado, fila] = certificadosACsv([certificado]).split("\r\n");
    expect(encabezado.startsWith('\uFEFF"Número";"Participante"')).toBe(true);
    expect(fila).toBe(
      '"CERT-TSA-2026-000001";"Ana Muñoz";"Curso ""A""; nivel 1";"Luis Ruiz";"8,50";"2026-01-10";"2027-07-10";"Vigente"',
    );
  });

  it("el CSV no deja fórmulas que Excel pueda ejecutar", () => {
    expect(certificadosACsv([{ ...certificado, nombreUsuario: "=1+1" }])).toContain(`"'=1+1"`);
  });

  it("la demostración busca, filtra y separa por instructor", async () => {
    const servicio = crearServicioDemo();
    const todos = await servicio.certificados({});
    expect(todos.total).toBe(2);
    expect(todos.elementos[0].fechaExpedicion >= todos.elementos[1].fechaExpedicion).toBe(true);
    expect((await servicio.certificados({ buscar: " MARIA " })).elementos.map((c) => c.nombreUsuario)).toEqual(["Maria Perez"]);
    expect((await servicio.certificados({ vigente: false })).total).toBe(0);
    expect((await servicio.certificados({}, 1)).total).toBe(1);
    expect((await servicio.certificados({}, 2)).total).toBe(0);
    const segunda = await servicio.certificados({ pagina: 1, tamano: 1 });
    expect([segunda.elementos.length, segunda.totalPaginas]).toEqual([1, 2]);
  });

  it("solo envía al servidor los filtros usados, también vigente=false", async () => {
    const fetch = vi.fn(async (_url: string) => Response.json({ elementos: [], pagina: 0, totalPaginas: 0, total: 0 }));
    vi.stubGlobal("fetch", fetch);
    await httpCursosService.certificados({ buscar: "", vigente: false, pagina: 0 }, 1);
    expect(String(fetch.mock.calls[0][0])).toMatch(/\/api\/certificados\?vigente=false&pagina=0$/);
  });
});

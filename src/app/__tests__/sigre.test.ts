import { beforeEach, describe, expect, it } from "vitest";
import { crearServicioDemo, type CursosService } from "../services/cursosService";
import {
  codigoQR,
  leerCodigoQR,
  motivoRechazoARL,
  notaDefinitiva,
  sumarMeses,
  verificarIntegridad,
  vigenciaMeses,
  type AfiliacionARL,
} from "../models/reglas";
import type { CursoEvento } from "../models/curso";

// Casos de prueba del plan de pruebas de SIGRE (CP-01 a CP-08) sobre el modo demostración.
// Datos: curso 1 = TSA avanzado en curso; curso 4 = reentrenamiento TSA por iniciar;
// usuarios 3 Maria (ARL V vigente), 4 Juan (ARL V que vence en 10 días), 5 Luis (ARL IV), 6 Diana (sin ARL).
describe("SIGRE: reglas de la Resolución 4272 de 2021", () => {
  let s: CursosService;
  beforeEach(() => {
    s = crearServicioDemo();
  });

  it("CP-01 inscribe a quien tiene ARL nivel V vigente en todas las fechas", async () => {
    const ins = await s.inscribir(4, 3);
    expect(ins.estado).toBe("PENDIENTE");
  });

  it("CP-02 rechaza ARL de nivel IV", async () => {
    await expect(s.inscribir(4, 5)).rejects.toMatchObject({ status: 422, message: expect.stringMatching(/nivel IV/) });
  });

  it("CP-03 rechaza ARL que no cubre las fechas del curso", async () => {
    await expect(s.inscribir(4, 4)).rejects.toThrow(/no cubre/);
  });

  it("CP-04 rechaza a quien no tiene ARL", async () => {
    await expect(s.inscribir(4, 6)).rejects.toThrow(/ARL registrada/);
  });

  it("CP-05 no permite programar una pista con más de 15 personas", async () => {
    await expect(
      s.crearCurso({
        nombreCurso: "TSA",
        duracionHoras: 8,
        fechaInicio: "2099-01-01T08:00:00",
        fechaFin: "2099-01-01T17:00:00",
        lugar: "Pista 1",
        cupoMaximo: 16,
        idInstructor: 1,
      }),
    ).rejects.toThrow(/entre 1 y 15/);
  });

  it("CP-06 registra la asistencia con el QR una sola vez", async () => {
    const [maria] = (await s.inscripcionesDeCurso(1)).filter((i) => i.idUsuario === 3);
    const conAsistencia = await s.registrarAsistenciaQR(codigoQR(maria));
    expect(conAsistencia.asistencia).toBeTruthy();
    await expect(s.registrarAsistenciaQR(codigoQR(maria))).rejects.toMatchObject({ status: 409 });
    await expect(s.registrarAsistenciaQR("texto cualquiera")).rejects.toMatchObject({ status: 400 });
  });

  it("CP-07 no califica sin asistencia y aprueba con nota definitiva >= 7 emitiendo certificado", async () => {
    const [juan] = (await s.inscripcionesDeCurso(1)).filter((i) => i.idUsuario === 4);
    await expect(s.calificar(juan.id, 8, 8)).rejects.toMatchObject({ status: 422 });
    await s.registrarAsistenciaQR(codigoQR(juan));
    await expect(s.calificar(juan.id, 11, 8)).rejects.toMatchObject({ status: 400 });
    const calificado = await s.calificar(juan.id, 7.5, 9);
    expect(calificado.notaDefinitiva).toBe(8.25);
    expect(calificado.estado).toBe("APROBADO");
    expect(calificado.certificado?.hash).toMatch(/^[0-9a-f]{64}$/);
    expect(calificado.certificado?.fechaVencimiento).toBe(
      sumarMeses(calificado.certificado!.fechaExpedicion, 18),
    );
  });

  it("CP-07b reprueba sin certificado cuando la nota es menor a 7", async () => {
    const [maria] = (await s.inscripcionesDeCurso(1)).filter((i) => i.idUsuario === 3);
    await s.registrarAsistenciaQR(codigoQR(maria));
    const r = await s.calificar(maria.id, 6, 7);
    expect(r.estado).toBe("NO_APROBADO");
    expect(r.certificado).toBeNull();
  });

  it("CP-08 verifica un certificado y detecta si fue alterado", async () => {
    const [aprobada] = (await s.inscripcionesDeUsuario(3)).filter((i) => i.certificado);
    const v = await s.verificarCertificado(aprobada.certificado!.numero);
    expect(v.integro).toBe(true);
    const alterado = { ...v.certificado, notaDefinitiva: 10 };
    expect(await verificarIntegridad(alterado)).toBe(false);
    await expect(s.verificarCertificado("CERT-NO-EXISTE")).rejects.toMatchObject({ status: 404 });
  });
});

describe("reglas puras", () => {
  const curso = {
    nombreCurso: "Trabajo Seguro en Alturas",
    fechaInicio: "2027-03-01T08:00:00",
    fechaFin: "2027-03-05T17:00:00",
  } as CursoEvento;
  const arl: AfiliacionARL = {
    idUsuario: 1,
    nombreArl: "ARL SURA",
    nivelRiesgo: "V",
    fechaInicioCobertura: "2027-01-01",
    fechaFinCobertura: "2027-03-05",
  };

  it("acepta cobertura que termina el último día del curso", () => {
    expect(motivoRechazoARL(arl, curso)).toBeNull();
  });

  it("no exige ARL en cursos que no son de alturas", () => {
    expect(motivoRechazoARL(null, { ...curso, nombreCurso: "Primeros Auxilios" })).toBeNull();
  });

  it("calcula la nota definitiva como el promedio con dos decimales", () => {
    expect(notaDefinitiva(7, 8)).toBe(7.5);
    expect(notaDefinitiva(6.67, 7)).toBe(6.84);
  });

  it("lee el QR que genera", () => {
    expect(leerCodigoQR(codigoQR({ id: 12, idUsuario: 3 }))).toEqual({ idInscripcion: 12, idUsuario: 3 });
  });

  it("aplica 12 meses de vigencia al reentrenamiento y 18 al resto", () => {
    expect(vigenciaMeses({ nombreCurso: "Reentrenamiento en Trabajo Seguro en Alturas" })).toBe(12);
    expect(vigenciaMeses({ nombreCurso: "Trabajo Seguro en Alturas - Nivel Avanzado" })).toBe(18);
    expect(sumarMeses("2026-08-31", 18)).toBe("2028-03-02");
  });
});

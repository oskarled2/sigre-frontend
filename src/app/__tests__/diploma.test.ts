import { describe, expect, it } from "vitest";
import { encabezado, horasEnLetras, nombreArchivo, nombrePropio, programaDeCurso, tamanoQueCabe } from "../models/diploma";
import { crearServicioDemo } from "../services/cursosService";

describe("diploma", () => {
  it("escribe las horas como ECM", () => {
    expect(horasEnLetras(8)).toBe("OCHO 8 horas");
    expect(horasEnLetras(1)).toBe("UNA 1 hora");
    expect(horasEnLetras(32)).toBe("TREINTA Y DOS 32 horas");
    expect(horasEnLetras(40)).toBe("CUARENTA 40 horas");
    expect(horasEnLetras(120)).toBe("120 horas");
  });

  it("el encabezado y la norma dependen del programa", () => {
    const { programa, resolucion } = programaDeCurso("Reentrenamiento en Trabajo Seguro en Alturas");
    expect(encabezado(programa)).toMatch(/PARA TRABAJOS EN ALTURAS$/);
    expect(resolucion).toBe("Resolución 4272 de 2021");
    expect(programaDeCurso("Vigía para espacios confinados").programa).toBe("CONFINADOS");
    expect(programaDeCurso("Primeros Auxilios")).toEqual({ programa: null, resolucion: null });
  });

  it("escribe el nombre con mayúsculas iniciales y respeta las partículas", () => {
    expect(nombrePropio("MARÍA DE LOS ÁNGELES PÉREZ")).toBe("María de los Ángeles Pérez");
    expect(nombrePropio("ana o'neill ruiz-gómez")).toBe("Ana O'Neill Ruiz-Gómez");
  });

  it("reduce la letra solo si el texto no cabe", () => {
    expect(tamanoQueCabe("CORTO", 27, 900, 0.8)).toBe(27);
    expect(tamanoQueCabe("X".repeat(60), 27, 900, 0.8)).toBeCloseTo(18.75);
  });

  it("el nombre del archivo no lleva caracteres prohibidos", () => {
    expect(nombreArchivo({ nombreParticipante: "Ana Ruiz", nombreCurso: "Alturas: nivel 1/2" })).toBe(
      "Diploma_Ana_Ruiz_Alturas_nivel_12.pdf",
    );
  });

  it("usa el diseño elegido en el curso, también si ya se emitió", async () => {
    const servicio = crearServicioDemo();
    const aprobada = (await servicio.inscripcionesDeUsuario(3)).find((i) => i.certificado)!;
    expect((await servicio.diploma(aprobada.id)).diseno).toBe("ECM");
    await servicio.cambiarDisenoDiploma(aprobada.idCurso, "AZUL");
    const diploma = await servicio.diploma(aprobada.id);
    expect(diploma.diseno).toBe("AZUL");
    expect(diploma.numero).toBe(aprobada.certificado!.numero);
    expect(diploma.institucion.nit).toBeUndefined();
  });

  it("sin certificado no hay diploma", async () => {
    await expect(crearServicioDemo().diploma(9999)).rejects.toMatchObject({ status: 404 });
  });
});

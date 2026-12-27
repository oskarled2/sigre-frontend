import { describe, expect, it } from "vitest";
import { cuposPorMes, cursosDelDia, diaAlCambiarMes, ocupacion, semanasDelMes } from "../lib/panel";
import type { CursoEvento } from "../models/curso";

const curso = (datos: Partial<CursoEvento>): CursoEvento => ({
  id: 1,
  nombreCurso: "Curso",
  duracionHoras: 8,
  fechaInicio: "2026-12-10T08:00:00",
  fechaFin: "2026-12-12T17:00:00",
  lugar: "Aula",
  cupoMaximo: 10,
  inscritos: 4,
  aforoDisponible: 6,
  estado: "PROGRAMADO",
  idInstructor: 1,
  nombreInstructor: "Carlos Ortega",
  ...datos,
});

describe("panel de inicio", () => {
  it("arma el calendario con el día 1 en su columna", () => {
    const semanas = semanasDelMes(2026, 11); // 1 de diciembre de 2026: martes
    expect(semanas[0]).toEqual([null, null, "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05"]);
    expect(semanas.flat().filter(Boolean)).toHaveLength(31);
    expect(semanas.every((s) => s.length === 7)).toBe(true);
  });

  it("incluye el primer y el último día del curso y excluye los cancelados", () => {
    const cursos = [curso({}), curso({ id: 2, estado: "CANCELADO" })];
    expect(cursosDelDia(cursos, "2026-12-09")).toHaveLength(0);
    expect(cursosDelDia(cursos, "2026-12-10")).toHaveLength(1);
    expect(cursosDelDia(cursos, "2026-12-12")).toHaveLength(1);
    expect(cursosDelDia(cursos, "2026-12-13")).toHaveLength(0);
  });

  it("al cambiar de mes elige el día 1, o hoy si vuelve al mes actual", () => {
    expect(diaAlCambiarMes("2026-12-27", 1, "2026-12-27")).toBe("2027-01-01");
    expect(diaAlCambiarMes("2027-01-31", 1, "2026-12-27")).toBe("2027-02-01");
    expect(diaAlCambiarMes("2027-01-15", -1, "2026-12-27")).toBe("2026-12-27");
  });

  it("agrupa por mes y cruza el cambio de año", () => {
    const meses = cuposPorMes([curso({}), curso({ id: 2, fechaInicio: "2027-01-05T08:00:00" })], new Date(2026, 11, 31));
    expect(meses.map((m) => m.clave)).toEqual(["2026-08", "2026-09", "2026-10", "2026-11", "2026-12", "2027-01"]);
    expect(meses[4]).toMatchObject({ cupos: 10, inscritos: 4 });
    expect(meses[5].cupos).toBe(10);
  });

  it("calcula la ocupación y no divide por cero", () => {
    expect(ocupacion([curso({}), curso({ inscritos: 9 })])).toEqual({ cupos: 20, inscritos: 13, porcentaje: 65 });
    expect(ocupacion([]).porcentaje).toBe(0);
  });
});

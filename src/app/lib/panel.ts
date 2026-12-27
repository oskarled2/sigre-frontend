// Cálculos del panel de inicio. Funciones puras sobre los cursos que devuelve el servicio.

import type { CursoEvento } from "../models/curso";

/** Degradado de marca del panel (botones, líneas y barras). */
export const GRADIENTE = "bg-gradient-to-r from-panel-menta to-panel-cian";

const dos = (n: number) => String(n).padStart(2, "0");

export interface CuposMes {
  clave: string; // AAAA-MM
  mes: string;
  cupos: number;
  inscritos: number;
}

export const cursoAbierto = (c: CursoEvento) => c.estado === "PROGRAMADO" || c.estado === "EN_CURSO";

/** Semanas del mes (domingo a sábado). Las casillas fuera del mes son null. */
export function semanasDelMes(anio: number, mes: number): (string | null)[][] {
  const vacias = new Date(anio, mes, 1).getDay();
  const dias = new Date(anio, mes + 1, 0).getDate();
  const casillas: (string | null)[] = Array(vacias).fill(null);
  for (let d = 1; d <= dias; d++) casillas.push(`${anio}-${dos(mes + 1)}-${dos(d)}`);
  while (casillas.length % 7) casillas.push(null);
  return Array.from({ length: casillas.length / 7 }, (_, i) => casillas.slice(i * 7, i * 7 + 7));
}

/** Día que queda elegido al pasar de mes: hoy si es el mes actual; si no, el día 1. */
export function diaAlCambiarMes(dia: string, n: number, hoy: string): string {
  const f = new Date(Number(dia.slice(0, 4)), Number(dia.slice(5, 7)) - 1 + n, 1);
  const mes = `${f.getFullYear()}-${dos(f.getMonth() + 1)}`;
  return hoy.startsWith(mes) ? hoy : `${mes}-01`;
}

/** Cursos no cancelados que se dictan en una fecha AAAA-MM-DD. */
export function cursosDelDia(cursos: CursoEvento[], dia: string): CursoEvento[] {
  return cursos.filter(
    (c) => c.estado !== "CANCELADO" && c.fechaInicio.slice(0, 10) <= dia && dia <= c.fechaFin.slice(0, 10),
  );
}

/** Cupos ofrecidos e inscritos según el mes en que inicia cada curso, desde 4 meses atrás hasta el siguiente. */
export function cuposPorMes(cursos: CursoEvento[], hoy: Date = new Date()): CuposMes[] {
  return [-4, -3, -2, -1, 0, 1].map((n) => {
    const f = new Date(hoy.getFullYear(), hoy.getMonth() + n, 1);
    const clave = `${f.getFullYear()}-${dos(f.getMonth() + 1)}`;
    const delMes = cursos.filter((c) => c.estado !== "CANCELADO" && c.fechaInicio.startsWith(clave));
    return {
      clave,
      mes: f.toLocaleDateString("es-CO", { month: "short" }).replace(".", ""),
      cupos: delMes.reduce((s, c) => s + c.cupoMaximo, 0),
      inscritos: delMes.reduce((s, c) => s + c.inscritos, 0),
    };
  });
}

export function ocupacion(cursos: CursoEvento[]) {
  const cupos = cursos.reduce((s, c) => s + c.cupoMaximo, 0);
  const inscritos = cursos.reduce((s, c) => s + c.inscritos, 0);
  return { cupos, inscritos, porcentaje: cupos ? Math.round((inscritos / cupos) * 100) : 0 };
}

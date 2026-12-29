// Clases virtuales de demostración. Los enlaces de reunión usan example.com (dominio reservado
// para ejemplos) y se cambian desde la pantalla "Clases virtuales".

import type { ClaseVirtual } from "../models/clase";

/** Fecha y hora local a cierta cantidad de minutos de ahora. */
function enMinutos(minutos: number): string {
  const f = new Date(Date.now() + minutos * 60_000);
  const dos = (n: number) => String(n).padStart(2, "0");
  return `${f.getFullYear()}-${dos(f.getMonth() + 1)}-${dos(f.getDate())}T${dos(f.getHours())}:${dos(f.getMinutes())}:00`;
}

function enDias(dias: number, hora: string): string {
  return `${enMinutos(dias * 1440).slice(0, 10)}T${hora}:00`;
}

const programaAlturas = {
  nombre: "Contenido del programa (PDF)",
  url: "https://ecmtc.com.co/wp-content/uploads/2023/11/TRABAJADOR-AUTORIZADO.pdf",
};

export function clasesDemo(): ClaseVirtual[] {
  return [
    {
      id: 1,
      idCurso: 1,
      titulo: "Marco legal: Resolución 4272 de 2021",
      inicio: enDias(-1, "08:00"),
      fin: enDias(-1, "10:00"),
      enlace: "https://example.com/clase-marco-legal",
      materiales: [programaAlturas],
    },
    {
      // Siempre está en curso, para poder probar el botón "Entrar a clase".
      id: 2,
      idCurso: 1,
      titulo: "Inspección de equipos de protección contra caídas",
      inicio: enMinutos(-10),
      fin: enMinutos(110),
      enlace: "https://example.com/clase-equipos",
      materiales: [programaAlturas],
    },
    {
      id: 3,
      idCurso: 1,
      titulo: "Repaso para la evaluación teórica",
      inicio: enDias(1, "18:00"),
      fin: enDias(1, "20:00"),
      enlace: "https://example.com/clase-repaso",
      materiales: [],
    },
    {
      id: 4,
      idCurso: 2,
      titulo: "Introducción a la seguridad industrial",
      inicio: enDias(14, "18:00"),
      fin: enDias(14, "21:00"),
      enlace: "https://example.com/clase-seguridad-industrial",
      materiales: [],
    },
  ];
}

// Datos de demostración. Se usan cuando no hay backend configurado (VITE_API_URL vacío),
// por ejemplo en la versión publicada en Netlify.
// Los usuarios y el instructor 1 coinciden con CargaDatosDemostracion del backend.

import type { CursoEvento, Inscripcion } from "../models/curso";
import type { AfiliacionARL } from "../models/reglas";

// Las fechas se calculan a partir de hoy para que la demostración no se quede vieja:
// siempre hay cursos en curso, por iniciar y finalizados.
function dia(desplazamiento: number, hora = "08:00"): string {
  const f = new Date();
  f.setDate(f.getDate() + desplazamiento);
  const mm = String(f.getMonth() + 1).padStart(2, "0");
  const dd = String(f.getDate()).padStart(2, "0");
  return `${f.getFullYear()}-${mm}-${dd}T${hora}:00`;
}

type CursoBase = Omit<CursoEvento, "inscritos" | "aforoDisponible">;

export const cursosDemo: CursoBase[] = [
  {
    id: 1,
    nombreCurso: "Trabajo Seguro en Alturas - Nivel Avanzado",
    tipo: "Trabajos en Alturas",
    duracionHoras: 40,
    fechaInicio: dia(-2),
    fechaFin: dia(2, "17:00"),
    lugar: "Aula 301 - Sede Principal",
    ciudad: "Cartagena",
    modalidad: "presencial",
    cupoMaximo: 15,
    estado: "EN_CURSO",
    idInstructor: 1,
    nombreInstructor: "Carlos Ortega",
    descripcion: "Curso de trabajo seguro en alturas nivel avanzado, conforme a la Resolución 4272 de 2021.",
    costo: 500000,
  },
  {
    id: 2,
    nombreCurso: "Seguridad Industrial Básica",
    tipo: "Seguridad Industrial",
    duracionHoras: 32,
    fechaInicio: dia(14, "18:00"),
    fechaFin: dia(18, "21:00"),
    lugar: "Aula Virtual",
    ciudad: "Virtual",
    modalidad: "virtual",
    cupoMaximo: 15,
    estado: "PROGRAMADO",
    idInstructor: 2,
    nombreInstructor: "Pedro Martínez",
    descripcion: "Fundamentos de seguridad industrial para empresas de todos los sectores.",
    costo: 350000,
  },
  {
    id: 3,
    nombreCurso: "Primeros Auxilios",
    tipo: "Primeros Auxilios",
    duracionHoras: 24,
    fechaInicio: dia(-90, "09:00"),
    fechaFin: dia(-88, "16:00"),
    lugar: "Aula 205 - Sede Principal",
    ciudad: "Cartagena",
    modalidad: "presencial",
    cupoMaximo: 15,
    estado: "FINALIZADO",
    idInstructor: 3,
    nombreInstructor: "Jorge Ramírez",
    descripcion: "Curso práctico de primeros auxilios y RCP.",
    costo: 280000,
  },
  {
    id: 4,
    nombreCurso: "Reentrenamiento en Trabajo Seguro en Alturas",
    tipo: "Trabajos en Alturas",
    duracionHoras: 40,
    fechaInicio: dia(21),
    fechaFin: dia(22, "17:00"),
    lugar: "Aula 301 - Sede Principal",
    ciudad: "Cartagena",
    modalidad: "hibrido",
    cupoMaximo: 15,
    estado: "PROGRAMADO",
    idInstructor: 1,
    nombreInstructor: "Carlos Ortega",
    descripcion: "Reentrenamiento anual obligatorio para trabajadores certificados en nivel avanzado.",
    costo: 650000,
  },
  {
    id: 5,
    nombreCurso: "Riesgo Eléctrico",
    tipo: "Riesgo Eléctrico",
    duracionHoras: 40,
    fechaInicio: dia(-3, "07:00"),
    fechaFin: dia(7, "12:00"),
    lugar: "Taller de prácticas",
    ciudad: "Cartagena",
    modalidad: "presencial",
    cupoMaximo: 15,
    estado: "EN_CURSO",
    idInstructor: 4,
    nombreInstructor: "Ana Méndez",
    descripcion: "Prevención de accidentes por riesgo eléctrico (RETIE).",
    costo: 420000,
  },
  {
    id: 6,
    nombreCurso: "Espacios Confinados",
    tipo: "Espacios Confinados",
    duracionHoras: 32,
    fechaInicio: dia(7),
    fechaFin: dia(11, "17:00"),
    lugar: "Zona de prácticas",
    ciudad: "Cartagena",
    modalidad: "presencial",
    cupoMaximo: 2,
    estado: "PROGRAMADO",
    idInstructor: 4,
    nombreInstructor: "Ana Méndez",
    descripcion: "Identificación de riesgos, monitoreo de atmósferas y rescate en espacios confinados.",
    costo: 480000,
  },
  {
    id: 7,
    nombreCurso: "Coordinador de Trabajo en Alturas",
    tipo: "Trabajos en Alturas",
    duracionHoras: 80,
    fechaInicio: dia(-130),
    fechaFin: dia(-126, "17:00"),
    lugar: "Aula 301 - Sede Principal",
    ciudad: "Cartagena",
    modalidad: "presencial",
    cupoMaximo: 15,
    estado: "FINALIZADO",
    idInstructor: 1,
    nombreInstructor: "Carlos Ortega",
    descripcion: "Formación para coordinadores de trabajo seguro en alturas.",
    costo: 900000,
  },
];

interface UsuarioDemo {
  id: number;
  nombre: string;
  correo: string;
}

// Asistentes de demostración (ids 3 y 4 iguales a los del backend).
export const asistentesDemo: UsuarioDemo[] = [
  { id: 3, nombre: "Maria Perez", correo: "maria.perez@correo.com" },
  { id: 4, nombre: "Juan Gomez", correo: "juan.gomez@correo.com" },
  { id: 5, nombre: "Luis Fernando Torres", correo: "luis.torres@correo.com" },
  { id: 6, nombre: "Diana Patricia Mora", correo: "diana.mora@correo.com" },
];

// [idUsuario, idCurso, estado, fechaInscripcion]
const inscripcionesBase: [number, number, Inscripcion["estado"], string][] = [
  [3, 1, "PAGADO", dia(-20, "10:15")],
  [3, 7, "APROBADO", dia(-140, "09:00")],
  [4, 1, "PAGADO", dia(-15, "14:30")],
  [4, 5, "PAGADO", dia(-25)],
  [5, 6, "PAGADO", dia(-8, "11:00")],
  [6, 6, "PAGADO", dia(-7, "16:20")],
  [6, 3, "APROBADO", dia(-100, "10:00")],
  [5, 7, "NO_APROBADO", dia(-139, "10:00")],
];

export function inscripcionesDemo(): Inscripcion[] {
  return inscripcionesBase.map(([idUsuario, idCurso, estado, fechaInscripcion], i) => {
    const usuario = asistentesDemo.find((u) => u.id === idUsuario)!;
    const curso = cursosDemo.find((c) => c.id === idCurso)!;
    return {
      id: i + 1,
      idUsuario,
      nombreUsuario: usuario.nombre,
      correoUsuario: usuario.correo,
      idCurso,
      nombreCurso: curso.nombreCurso,
      lugarCurso: curso.lugar,
      fechaInicioCurso: curso.fechaInicio,
      fechaInscripcion,
      estado,
    };
  });
}

// [idInscripcion, asistencia, notaTeorica, notaPractica] de los cursos ya finalizados.
// Los certificados de los aprobados los firma el servicio al iniciar (necesita SHA-256).
export const evaluacionesDemo: [number, string, number, number][] = [
  [2, dia(-130, "07:45"), 9.2, 9.6],
  [7, dia(-90, "08:50"), 8.4, 8.0],
  [8, dia(-130, "07:55"), 6.0, 6.5],
];

// Afiliaciones a ARL (tabla afiliaciones_arl). Cubren los casos de prueba de RF-01:
// Maria vigente nivel V, Juan nivel V que vence pronto, Luis nivel IV y Diana sin ARL.
export const afiliacionesDemo: AfiliacionARL[] = [
  { idUsuario: 3, nombreArl: "ARL SURA", nivelRiesgo: "V", fechaInicioCobertura: dia(-200).slice(0, 10), fechaFinCobertura: dia(200).slice(0, 10) },
  { idUsuario: 4, nombreArl: "Positiva", nivelRiesgo: "V", fechaInicioCobertura: dia(-300).slice(0, 10), fechaFinCobertura: dia(10).slice(0, 10) },
  { idUsuario: 5, nombreArl: "Colmena", nivelRiesgo: "IV", fechaInicioCobertura: dia(-100).slice(0, 10), fechaFinCobertura: dia(300).slice(0, 10) },
];

// Instructores con id de la tabla instructor del backend (en el backend de demostración solo existe el 1).
export const instructoresDemo = [
  { id: 1, nombre: "Carlos Ortega" },
  { id: 2, nombre: "Pedro Martínez" },
  { id: 3, nombre: "Jorge Ramírez" },
  { id: 4, nombre: "Ana Méndez" },
];

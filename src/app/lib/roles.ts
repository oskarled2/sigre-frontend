// Roles del sistema SIGRE y qué puede hacer cada uno.
// Toda la app consulta este archivo: si cambia una regla, se cambia aquí.

export type UserRole = "participante" | "instructor" | "administrador";

/** Nombre del rol en la tabla rol del backend. */
export const ROL_BACKEND: Record<UserRole, "ASISTENTE" | "INSTRUCTOR" | "ADMIN"> = {
  participante: "ASISTENTE",
  instructor: "INSTRUCTOR",
  administrador: "ADMIN",
};

/** Rol de la página para un rol del backend; el coordinador tiene los mismos permisos que el administrador. */
export function rolDesdeBackend(rol: string): UserRole | null {
  if (rol === "COORDINADOR") return "administrador";
  return (Object.keys(ROL_BACKEND) as UserRole[]).find((r) => ROL_BACKEND[r] === rol) ?? null;
}

export interface SessionUser {
  role: UserRole;
  /** id_usuario en el backend */
  idUsuario: number;
  /** id del registro en la tabla instructor (solo para instructores) */
  idInstructor?: number;
  nombre: string;
  email: string;
  /** Entró con una contraseña temporal: hasta cambiarla el servidor no le permite nada más. */
  debeCambiarClave?: boolean;
}

// Usuarios de demostración. Son los mismos que crea CargaDatosDemostracion en el backend
// (perfil dev). Con backend no se usan: los datos vienen de POST /api/auth/login.
export const DEMO_USERS: Record<UserRole, Omit<SessionUser, "email">> = {
  participante: { role: "participante", idUsuario: 3, nombre: "Maria Perez" },
  instructor: { role: "instructor", idUsuario: 2, idInstructor: 1, nombre: "Carlos Ortega" },
  administrador: { role: "administrador", idUsuario: 1, nombre: "Elkin Caicedo Martelo" },
};

export const ROLE_LABEL: Record<UserRole, string> = {
  participante: "Participante",
  instructor: "Instructor",
  administrador: "Administrador",
};

export type NavId =
  | "inicio"
  | "eventos"
  | "clases"
  | "participantes"
  | "instructores"
  | "certificados"
  | "reportes";

interface NavItem {
  id: NavId;
  label: string;
}

const NAV_BY_ROLE: Record<UserRole, NavItem[]> = {
  participante: [
    { id: "inicio", label: "INICIO" },
    { id: "eventos", label: "CURSOS" },
    { id: "clases", label: "CLASES VIRTUALES" },
    { id: "certificados", label: "MIS CERTIFICADOS" },
  ],
  instructor: [
    { id: "inicio", label: "INICIO" },
    { id: "eventos", label: "MIS CURSOS" },
    { id: "clases", label: "CLASES VIRTUALES" },
    { id: "participantes", label: "MIS PARTICIPANTES" },
    { id: "certificados", label: "CERTIFICADOS" },
  ],
  administrador: [
    { id: "inicio", label: "INICIO" },
    { id: "eventos", label: "CURSOS" },
    { id: "clases", label: "CLASES VIRTUALES" },
    { id: "participantes", label: "PARTICIPANTES" },
    { id: "instructores", label: "INSTRUCTORES" },
    { id: "certificados", label: "CERTIFICADOS" },
    { id: "reportes", label: "REPORTES" },
  ],
};

export function navItemsFor(role: UserRole): NavItem[] {
  return NAV_BY_ROLE[role];
}

export function canAccess(role: UserRole, id: NavId): boolean {
  return NAV_BY_ROLE[role].some((item) => item.id === id);
}

// Acciones puntuales dentro de los módulos.
export const can = {
  gestionarEventos: (role: UserRole) => role === "administrador",
  verBorradores: (role: UserRole) => role === "administrador",
  inscribirse: (role: UserRole) => role === "participante",
  gestionarParticipantes: (role: UserRole) => role === "administrador",
  /** El instructor solo en sus cursos; el administrador en todos. */
  gestionarClases: (role: UserRole) => role !== "participante",
  emitirCertificados: (role: UserRole) => role !== "participante",
  /** El participante ve la suya; el instructor ninguna, porque incluye datos personales y de salud. */
  verFichas: (role: UserRole) => role !== "instructor",
  /** El instructor la registra leyendo el QR. */
  registrarAsistenciaManual: (role: UserRole) => role === "administrador",
};

// Compara nombres de instructor tolerando apellidos extra
// ("Ing. María González" vs "Ing. María González Pérez").
export function mismoInstructor(a: string, b: string): boolean {
  const x = a.trim().toLowerCase();
  const y = b.trim().toLowerCase();
  return x.startsWith(y) || y.startsWith(x);
}

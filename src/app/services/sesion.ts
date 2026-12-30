// Inicio de sesión contra el backend. El modo demostración no pasa por aquí.
//
// La sesión se guarda en sessionStorage: sobrevive a recargar la página y se borra al cerrar la pestaña,
// porque los participantes pueden entrar desde computadores compartidos.

import { ApiError, apiFetch, usarToken } from "./http";
import { rolDesdeBackend, type SessionUser } from "../lib/roles";

const CLAVE = "sigre.sesion";

/** Respuesta de POST /api/auth/login (SesionResponse). */
interface SesionResponse {
  token: string;
  vence: string;
  idUsuario: number;
  nombre: string;
  correo: string;
  rol: string;
  idInstructor?: number | null;
  debeCambiarClave?: boolean;
}

interface SesionGuardada {
  token: string;
  vence: string;
  usuario: SessionUser;
}

export async function iniciarSesion(correo: string, clave: string): Promise<SessionUser> {
  return abrir(
    await apiFetch<SesionResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ correo: correo.trim(), clave }),
    }),
  );
}

/** Cambia la contraseña propia. El servidor cierra las demás sesiones y entrega una nueva para esta. */
export async function cambiarClave(actual: string, nueva: string): Promise<SessionUser> {
  const sesion = sessionStorage.getItem(CLAVE);
  const respuesta = await apiFetch<SesionResponse>("/api/auth/clave", {
    method: "POST",
    body: JSON.stringify({ actual, nueva }),
  });
  // Si salió mientras se guardaba, la contraseña ya cambió pero no se le vuelve a abrir la sesión
  if (sessionStorage.getItem(CLAVE) !== sesion) throw new ApiError("Ya habías salido de la sesión", 401);
  return abrir(respuesta);
}

function abrir(r: SesionResponse): SessionUser {
  const role = rolDesdeBackend(r.rol);
  if (!role) throw new ApiError("Tu cuenta tiene un rol que esta página no reconoce", 403);
  const usuario: SessionUser = {
    role,
    idUsuario: r.idUsuario,
    idInstructor: r.idInstructor ?? undefined,
    nombre: r.nombre,
    email: r.correo,
    debeCambiarClave: r.debeCambiarClave ?? false,
  };
  const guardada: SesionGuardada = { token: r.token, vence: r.vence, usuario };
  sessionStorage.setItem(CLAVE, JSON.stringify(guardada));
  usarToken(r.token);
  return usuario;
}

/** Sesión de esta pestaña si todavía no vence; se usa al recargar la página. */
export function recuperarSesion(): SessionUser | null {
  try {
    const guardada = JSON.parse(sessionStorage.getItem(CLAVE) ?? "null") as SesionGuardada | null;
    if (guardada && new Date(guardada.vence) > new Date()) {
      usarToken(guardada.token);
      return guardada.usuario;
    }
  } catch {
    /* contenido dañado: se pide entrar de nuevo */
  }
  cerrarSesion();
  return null;
}

export function cerrarSesion() {
  usarToken(null);
  sessionStorage.removeItem(CLAVE);
}

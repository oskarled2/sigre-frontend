// Cliente HTTP mínimo para la API de SIGRE (Spring Boot).
// La URL base sale de la variable de entorno VITE_API_URL (archivo .env.local).

export const API_URL: string = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");

/** true cuando hay backend configurado; si no, la app usa los datos de demostración. */
export const usaBackend = API_URL !== "";

/** Error de la API con el mensaje que envía el backend (formato ProblemDetail de Spring). */
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

let token: string | null = null;
let avisarVencida = () => {};

/** Token que acompaña cada petición; null al cerrar sesión. */
export function usarToken(nuevo: string | null) {
  token = nuevo;
}

/** Qué hacer cuando el servidor deja de aceptar la sesión. */
export function alVencerSesion(fn: () => void) {
  avisarVencida = fn;
}

/** Mensajes para respuestas que llegan sin explicación del backend. */
const MENSAJE_ESTADO: Record<number, string> = {
  403: "No tienes permiso para hacer esto",
  500: "El servidor tuvo un problema. Inténtalo de nuevo",
};

async function pedir(ruta: string, init: RequestInit): Promise<Response> {
  const enviado = token;
  let respuesta: Response;
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, {
      ...init,
      headers: {
        // Con un archivo, el navegador pone el tipo y el separador de las partes
        ...(!(init.body instanceof FormData) && { "Content-Type": "application/json" }),
        Accept: "application/json",
        ...(enviado && { Authorization: `Bearer ${enviado}` }),
        ...init.headers,
      },
    });
  } catch {
    throw new ApiError("No se pudo conectar con el servidor de SIGRE. ¿Está encendido el backend?", 0);
  }

  if (respuesta.status === 401 && enviado) {
    // Varias peticiones pueden fallar a la vez, o ser de una sesión anterior: se avisa solo una vez
    if (token === enviado) {
      token = null;
      avisarVencida();
    }
    throw new ApiError("Tu sesión terminó. Vuelve a entrar", 401);
  }

  if (!respuesta.ok) {
    let mensaje = MENSAJE_ESTADO[respuesta.status] ?? `Error ${respuesta.status}`;
    try {
      const problema = await respuesta.json();
      // ProblemDetail: { title, detail, status, errores? }
      mensaje = problema.detail ?? problema.title ?? mensaje;
      if (problema.errores && typeof problema.errores === "object") {
        mensaje += ": " + Object.values(problema.errores).join(", ");
      }
    } catch {
      /* respuesta sin cuerpo JSON */
    }
    throw new ApiError(mensaje, respuesta.status);
  }

  return respuesta;
}

export async function apiFetch<T>(ruta: string, init: RequestInit = {}): Promise<T> {
  const respuesta = await pedir(ruta, init);
  if (respuesta.status === 204) return undefined as T;
  return (await respuesta.json()) as T;
}

/** Descarga un archivo protegido por la sesión. */
export async function apiArchivo(ruta: string): Promise<Blob> {
  return (await pedir(ruta, { headers: { Accept: "*/*" } })).blob();
}

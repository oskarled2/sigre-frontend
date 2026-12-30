import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { alVencerSesion, apiFetch } from "../services/http";
import { cambiarClave, cerrarSesion, iniciarSesion, recuperarSesion } from "../services/sesion";

const en = (horas: number) => new Date(Date.now() + horas * 3_600_000).toISOString();
const respuesta = (cambio = {}) => ({
  token: "abc",
  vence: en(8),
  idUsuario: 2,
  nombre: "Carlos Ortega",
  correo: "instructor@ecm.com",
  rol: "INSTRUCTOR",
  idInstructor: 1,
  ...cambio,
});
const servidor = (estado: number, cuerpo?: unknown) => {
  const fetch = vi.fn(async (_url: string, _init: RequestInit) =>
    new Response(cuerpo === undefined ? null : JSON.stringify(cuerpo), { status: estado }),
  );
  vi.stubGlobal("fetch", fetch);
  return fetch;
};
const cabecera = (fetch: ReturnType<typeof servidor>) =>
  (fetch.mock.lastCall![1].headers as Record<string, string>).Authorization;

beforeEach(() => {
  const datos = new Map<string, string>();
  vi.stubGlobal("sessionStorage", {
    getItem: (k: string) => datos.get(k) ?? null,
    setItem: (k: string, v: string) => datos.set(k, v),
    removeItem: (k: string) => datos.delete(k),
  });
});
afterEach(() => {
  cerrarSesion();
  alVencerSesion(() => {});
  vi.unstubAllGlobals();
});

describe("sesión con el backend", () => {
  it("toma el rol de la cuenta y envía el token en las siguientes peticiones", async () => {
    servidor(200, respuesta());
    expect(await iniciarSesion(" instructor@ecm.com ", "x")).toMatchObject({ role: "instructor", idInstructor: 1 });
    const fetch = servidor(200, []);
    await apiFetch("/api/cursos");
    expect(cabecera(fetch)).toBe("Bearer abc");
    cerrarSesion();
    await apiFetch("/api/cursos");
    expect(cabecera(fetch)).toBeUndefined();
  });

  it("el coordinador entra como administrador y un rol desconocido no entra", async () => {
    servidor(200, respuesta({ rol: "COORDINADOR", idInstructor: null }));
    expect(await iniciarSesion("c@ecm.com", "x")).toMatchObject({ role: "administrador", idInstructor: undefined });
    cerrarSesion();
    servidor(200, respuesta({ rol: "OTRO" }));
    await expect(iniciarSesion("o@ecm.com", "x")).rejects.toThrow("rol");
    expect(recuperarSesion()).toBeNull();
  });

  it("recupera la sesión al recargar, salvo que ya haya vencido", async () => {
    servidor(200, respuesta());
    await iniciarSesion("instructor@ecm.com", "x");
    expect(recuperarSesion()).toMatchObject({ nombre: "Carlos Ortega" });
    servidor(200, respuesta({ vence: en(-1) }));
    await iniciarSesion("instructor@ecm.com", "x");
    expect(recuperarSesion()).toBeNull();
  });

  it("una clave incorrecta no se confunde con una sesión vencida", async () => {
    const vencida = vi.fn();
    alVencerSesion(vencida);
    servidor(401, { detail: "Correo o clave incorrectos" });
    await expect(iniciarSesion("a@ecm.com", "x")).rejects.toThrow("Correo o clave incorrectos");
    expect(vencida).not.toHaveBeenCalled();
  });

  it("cambiar la contraseña renueva la sesión, salvo que la persona ya haya salido", async () => {
    servidor(200, respuesta({ debeCambiarClave: true }));
    expect(await iniciarSesion("instructor@ecm.com", "x")).toMatchObject({ debeCambiarClave: true });
    servidor(200, respuesta({ token: "nuevo" }));
    expect(await cambiarClave("x", "y")).toMatchObject({ debeCambiarClave: false });

    const pendiente = cambiarClave("y", "z");
    cerrarSesion();
    await expect(pendiente).rejects.toThrow("salido");
    expect(recuperarSesion()).toBeNull();
  });

  it("avisa una sola vez cuando el servidor deja de aceptar la sesión", async () => {
    servidor(200, respuesta());
    await iniciarSesion("instructor@ecm.com", "x");
    const vencida = vi.fn();
    alVencerSesion(vencida);
    servidor(401);
    const todas = await Promise.allSettled([apiFetch("/api/cursos"), apiFetch("/api/cursos")]);
    expect(todas.every((r) => r.status === "rejected")).toBe(true);
    expect(vencida).toHaveBeenCalledTimes(1);
  });
});

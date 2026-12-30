// Cuentas de participantes e instructores. Solo existe con backend: la demostración usa sus propias pantallas.

import { apiFetch } from "./http";
import type { Cuenta, CuentaRequest, Pagina, RolCuenta } from "../models/cuenta";

export interface CuentaConClave {
  cuenta: Cuenta;
  /** El servidor no la vuelve a mostrar. */
  claveTemporal: string;
}

export interface FiltroCuentas {
  rol: RolCuenta;
  buscar?: string;
  activo?: boolean;
  pagina?: number;
  tamano?: number;
}

const enviar = (method: string, cuerpo?: unknown): RequestInit => ({
  method,
  ...(cuerpo !== undefined && { body: JSON.stringify(cuerpo) }),
});

export const cuentasService = {
  buscar: (filtro: FiltroCuentas) => {
    const parametros = new URLSearchParams();
    for (const [clave, valor] of Object.entries(filtro)) {
      if (valor !== undefined && valor !== "") parametros.set(clave, String(valor));
    }
    return apiFetch<Pagina<Cuenta>>(`/api/usuarios?${parametros}`);
  },
  crear: (datos: CuentaRequest) => apiFetch<CuentaConClave>("/api/usuarios", enviar("POST", datos)),
  actualizar: (id: number, datos: CuentaRequest) => apiFetch<Cuenta>(`/api/usuarios/${id}`, enviar("PUT", datos)),
  cambiarEstado: (id: number, activo: boolean) =>
    apiFetch<Cuenta>(`/api/usuarios/${id}/estado`, enviar("PATCH", { activo })),
  asignarClaveTemporal: (id: number) =>
    apiFetch<CuentaConClave>(`/api/usuarios/${id}/clave-temporal`, enviar("POST")),
};

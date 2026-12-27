import { describe, expect, it } from "vitest";
import { limitesArrastre, ventanaCentrada } from "../lib/ventana";

describe("ventana de certificados", () => {
  it.each([
    { width: 1920, height: 1080 },
    { width: 1366, height: 768 },
    { width: 375, height: 812 },
  ])("abre centrada y completa en $width x $height", (pantalla) => {
    const v = ventanaCentrada(pantalla);
    expect(v.x).toBeGreaterThanOrEqual(0);
    expect(v.y).toBeGreaterThanOrEqual(0);
    expect(v.x * 2 + v.width).toBe(pantalla.width);
    expect(v.y * 2 + v.height).toBe(pantalla.height);
  });

  it("al arrastrar siempre deja visible parte de la barra de título", () => {
    const pantalla = { width: 1366, height: 768 };
    const v = ventanaCentrada(pantalla);
    const l = limitesArrastre(v, pantalla);
    expect(l.top).toBe(0);
    expect(l.left + v.width).toBeGreaterThan(0);
    expect(l.right).toBeLessThan(pantalla.width);
    expect(l.bottom).toBeLessThan(pantalla.height);
  });
});

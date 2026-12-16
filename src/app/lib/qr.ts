import qrcode from "qrcode-generator";

/** Matriz del código QR como SVG (sin depender de servicios externos). */
export function qrSvg(texto: string, tamañoCelda = 6): string {
  const qr = qrcode(0, "M");
  qr.addData(texto);
  qr.make();
  return qr.createSvgTag({ cellSize: tamañoCelda, margin: 2, scalable: true });
}

import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { Diploma } from "../components/Diploma";
import { nombreArchivo, type DatosDiploma } from "../models/diploma";

/** Crea el PDF en una hoja A4 horizontal y lo descarga. */
export async function descargarDiploma(datos: DatosDiploma, aviso?: string): Promise<string> {
  // Pesan bastante: solo se cargan al descargar
  const [{ jsPDF }, { default: html2canvas }] = await Promise.all([import("jspdf"), import("html2canvas-pro")]);

  // Se dibuja a tamaño real fuera de la pantalla: la vista previa está reducida
  const caja = document.createElement("div");
  caja.setAttribute("aria-hidden", "true");
  caja.style.cssText = "position:fixed;left:-10000px;top:0";
  document.body.appendChild(caja);
  const raiz = createRoot(caja);
  try {
    flushSync(() => raiz.render(<Diploma datos={datos} aviso={aviso} />));
    await Promise.all([...caja.querySelectorAll("img")].map((img) => img.decode()));
    await document.fonts.ready;
    const lienzo = await html2canvas(caja.firstElementChild as HTMLElement, { scale: 2.5, logging: false, backgroundColor: "#ffffff" });

    const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    pdf.setProperties({ title: `Diploma ${datos.numero}`.trim(), author: datos.institucion.nombre });
    pdf.addImage(lienzo.toDataURL("image/jpeg", 0.93), "JPEG", 0, 0, 297, 210);
    const archivo = nombreArchivo(datos);
    pdf.save(archivo);
    return archivo;
  } finally {
    raiz.unmount();
    caja.remove();
  }
}

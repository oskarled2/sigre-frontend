import { toast } from "sonner@2.0.3";

/** Copia un texto y avisa el resultado. */
export async function copiar(texto: string, exito: string) {
  try {
    await navigator.clipboard.writeText(texto);
    toast.success(exito);
  } catch {
    toast.error("No se pudo copiar", { description: "Selecciona el texto y cópialo a mano" });
  }
}

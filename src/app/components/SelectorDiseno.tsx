import { DISENOS, type DisenoDiploma } from "../models/diploma";
import { cn } from "./ui/utils";

interface SelectorDisenoProps {
  valor: DisenoDiploma;
  onCambiar: (diseno: DisenoDiploma) => void;
  deshabilitado?: boolean;
}

/** Elige entre los dos diseños de diploma. */
export function SelectorDiseno({ valor, onCambiar, deshabilitado }: SelectorDisenoProps) {
  return (
    <div role="group" aria-label="Diseño del diploma" className="inline-flex rounded-lg border border-panel-linea overflow-hidden">
      {DISENOS.map((d) => (
        <button
          key={d.id}
          type="button"
          aria-pressed={valor === d.id}
          disabled={deshabilitado}
          onClick={() => valor !== d.id && onCambiar(d.id)}
          className={cn(
            "px-3 py-2 text-sm font-medium disabled:opacity-60",
            valor === d.id ? "bg-panel-menta text-panel-tinta" : "text-white hover:bg-white/10",
          )}
        >
          {d.nombre}
        </button>
      ))}
    </div>
  );
}

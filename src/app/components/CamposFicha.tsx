// Piezas de los formularios de la ficha y de la declaración de consumo.
import { useId, type ReactNode } from "react";
import { Button } from "./ui/button";
import { Label } from "./ui/label";
import { cn } from "./ui/utils";
import { GRADIENTE } from "../lib/panel";

export const mensaje = (e: unknown) => (e instanceof Error ? e.message : "Ocurrió un error. Inténtalo de nuevo");

export function Campo({ label, opcional, children }: { label: string; opcional?: boolean; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="space-y-1.5 min-w-0">
      <Label htmlFor={id}>
        {label}
        {opcional && <span className="font-normal text-panel-texto"> (opcional)</span>}
      </Label>
      {children(id)}
    </div>
  );
}

export function SiNo({ pregunta, valor, onCambio }: { pregunta: string; valor: boolean | null; onCambio: (v: boolean) => void }) {
  const nombre = useId();
  return (
    <fieldset className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
      <legend className="sr-only">{pregunta}</legend>
      <span aria-hidden="true" className="text-sm text-white">
        {pregunta}
      </span>
      <span className="flex gap-5">
        {[true, false].map((opcion) => (
          <label key={String(opcion)} className="flex items-center gap-2 py-1 text-sm cursor-pointer">
            <input
              type="radio"
              name={nombre}
              className="w-4 h-4 accent-panel-menta"
              checked={valor === opcion}
              onChange={() => onCambio(opcion)}
            />
            {opcion ? "Sí" : "No"}
          </label>
        ))}
      </span>
    </fieldset>
  );
}

export function BotonGuardar({ guardando, children }: { guardando: boolean; children: ReactNode }) {
  return (
    <Button type="submit" disabled={guardando} className={cn(GRADIENTE, "text-panel-tinta hover:brightness-110")}>
      {guardando ? "Guardando…" : children}
    </Button>
  );
}

export function Problema({ children }: { children: string | null }) {
  return children ? (
    <p role="alert" className="text-sm text-red-300">
      {children}
    </p>
  ) : null;
}

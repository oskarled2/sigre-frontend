import { useId, useState, type FormEvent } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { cn } from "./ui/utils";
import { GRADIENTE } from "../lib/panel";
import type { SessionUser } from "../lib/roles";
import { CLAVE_MINIMA, errorCambioClave } from "../models/cuenta";
import { cambiarClave } from "../services/sesion";

interface CambiarClaveProps {
  /** La contraseña actual es la temporal que entregó ECM. */
  esTemporal?: boolean;
  onCambiada: (usuario: SessionUser) => void;
}

/** Formulario para cambiar la contraseña propia en el backend. */
export function CambiarClave({ esTemporal, onCambiada }: CambiarClaveProps) {
  const id = useId();
  const [form, setForm] = useState({ actual: "", nueva: "", repetida: "" });
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const problema = errorCambioClave(form.actual, form.nueva, form.repetida);
    setError(problema);
    if (problema) return;
    setGuardando(true);
    try {
      const usuario = await cambiarClave(form.actual, form.nueva);
      setForm({ actual: "", nueva: "", repetida: "" });
      onCambiada(usuario);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cambiar la contraseña");
    } finally {
      setGuardando(false);
    }
  };

  const campo = (nombre: keyof typeof form, label: string, autoComplete: string) => (
    <div className="space-y-1.5">
      <Label htmlFor={id + nombre}>{label}</Label>
      <Input
        id={id + nombre}
        type="password"
        autoComplete={autoComplete}
        maxLength={72}
        value={form[nombre]}
        onChange={(e) => setForm({ ...form, [nombre]: e.target.value })}
        aria-describedby={nombre === "nueva" ? `${id}ayuda` : undefined}
      />
      {nombre === "nueva" && (
        <p id={`${id}ayuda`} className="text-xs text-panel-texto">
          Mínimo {CLAVE_MINIMA} caracteres, sin tu documento ni tu correo. Una frase corta es fácil de recordar.
        </p>
      )}
    </div>
  );

  return (
    <form onSubmit={enviar} noValidate className="space-y-4">
      {campo("actual", esTemporal ? "Contraseña temporal" : "Contraseña actual", "current-password")}
      {campo("nueva", "Contraseña nueva", "new-password")}
      {campo("repetida", "Repite la contraseña nueva", "new-password")}
      {error && (
        <p role="alert" className="text-sm text-red-300">
          {error}
        </p>
      )}
      <Button type="submit" disabled={guardando} className={cn(GRADIENTE, "w-full text-panel-tinta hover:brightness-110")}>
        {guardando ? "Guardando…" : "Cambiar contraseña"}
      </Button>
    </form>
  );
}

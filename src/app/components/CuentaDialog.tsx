import { useState, type FormEvent } from "react";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog";
import { Input } from "./ui/input";
import { cn } from "./ui/utils";
import { Campo } from "./CamposFicha";
import { CamposArl, CamposPersona } from "./CamposPersona";
import { GRADIENTE } from "../lib/panel";
import {
  aFormularioCuenta,
  cuentaParaEnviar,
  errorCuenta,
  type Cuenta,
  type CuentaRequest,
  type FormularioCuenta,
  type RolCuenta,
} from "../models/cuenta";

interface CuentaDialogProps {
  rol: RolCuenta;
  /** null para crear una cuenta. */
  cuenta: Cuenta | null;
  onCerrar: () => void;
  onGuardar: (datos: CuentaRequest) => Promise<void>;
}

/** Crea o corrige una cuenta. Se monta cada vez que se abre, así empieza con los datos de esa cuenta. */
export function CuentaDialog({ rol, cuenta, onCerrar, onGuardar }: CuentaDialogProps) {
  const [form, setForm] = useState<FormularioCuenta>(() => aFormularioCuenta(cuenta));
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const persona = rol === "INSTRUCTOR" ? "instructor" : "participante";

  const texto = (label: string, valor: string, onCambio: (v: string) => void, maxLength: number, type = "text") => (
    <Campo label={label}>
      {(id) => (
        <Input id={id} type={type} maxLength={maxLength} value={valor} onChange={(e) => onCambio(e.target.value)} />
      )}
    </Campo>
  );
  const licencia = (cambio: Partial<FormularioCuenta["licencia"]>) =>
    setForm((f) => ({ ...f, licencia: { ...f.licencia, ...cambio } }));

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const problema = errorCuenta(form, rol, !!cuenta?.arl);
    setError(problema);
    if (problema) return;
    setGuardando(true);
    try {
      await onGuardar(cuentaParaEnviar(form, rol));
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar la cuenta");
      setGuardando(false);
    }
  };

  return (
    <Dialog open onOpenChange={(abierto) => !abierto && !guardando && onCerrar()}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{cuenta ? `Editar ${persona}` : `Nuevo ${persona}`}</DialogTitle>
          <DialogDescription>
            {cuenta
              ? "Si cambias el correo, la persona entrará con el nuevo."
              : "Al guardar verás una contraseña temporal para entregarle a la persona."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={enviar} noValidate className="space-y-6">
          <CamposPersona form={form} onCambio={(cambio) => setForm((f) => ({ ...f, ...cambio }))} />

          {rol === "INSTRUCTOR" ? (
            <fieldset className="space-y-4">
              <legend className="font-semibold text-white">Licencia SST</legend>
              <div className="grid sm:grid-cols-2 gap-4">
                {texto("Especialidad", form.licencia.especialidad, (v) => licencia({ especialidad: v }), 100)}
                {texto("Número de licencia", form.licencia.numero, (v) => licencia({ numero: v }), 50)}
                {texto("Vence el", form.licencia.vencimiento, (v) => licencia({ vencimiento: v }), 10, "date")}
              </div>
            </fieldset>
          ) : (
            <fieldset className="space-y-4">
              <legend className="font-semibold text-white">
                ARL <span className="font-normal text-panel-texto">(opcional)</span>
              </legend>
              <p className="text-sm text-panel-texto">
                Para inscribirse en cursos de alturas necesita nivel V y cobertura durante todo el curso.
              </p>
              <CamposArl arl={form.arl} onCambio={(cambio) => setForm((f) => ({ ...f, arl: { ...f.arl, ...cambio } }))} />
            </fieldset>
          )}

          {error && (
            <p role="alert" className="text-sm text-red-300">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" disabled={guardando} onClick={onCerrar}>
              Cancelar
            </Button>
            <Button type="submit" disabled={guardando} className={cn(GRADIENTE, "text-panel-tinta hover:brightness-110")}>
              {guardando ? "Guardando…" : cuenta ? "Guardar cambios" : `Crear ${persona}`}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

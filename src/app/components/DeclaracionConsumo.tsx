import { useState, type FormEvent } from "react";
import { toast } from "sonner@2.0.3";
import { BotonGuardar, Problema, SiNo, mensaje } from "./CamposFicha";
import type { Inscripcion } from "../models/curso";
import type { Salud } from "../models/ficha";
import { fichaService } from "../services/fichaService";

interface DeclaracionConsumoProps {
  inscripcion: Inscripcion;
  salud: Salud;
  /** El personal de ECM puede ver el motivo y corregir la respuesta. */
  esPersonal: boolean;
  onSalud: (salud: Salud) => void;
}

/** Declaración del día: quien consumió alcohol o sustancias en las últimas 24 horas no se admite. */
export function DeclaracionConsumo({ inscripcion, salud, esPersonal, onSalud }: DeclaracionConsumoProps) {
  const [alcohol, setAlcohol] = useState<boolean | null>(null);
  const [sustancias, setSustancias] = useState<boolean | null>(null);
  const [corrigiendo, setCorrigiendo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const estado = salud.estadoDeclaracion;

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (alcohol === null || sustancias === null) {
      setError("Responde las dos preguntas");
      return;
    }
    setError(null);
    setGuardando(true);
    try {
      onSalud(await fichaService.declararConsumo(inscripcion, { alcohol, sustancias }));
      setCorrigiendo(false);
      setAlcohol(null);
      setSustancias(null);
      toast.success("Declaración guardada");
    } catch (err) {
      setError(mensaje(err));
    } finally {
      setGuardando(false);
    }
  };

  const consumos = [salud.consumioAlcohol24h && "alcohol", salud.consumioSustancias24h && "sustancias psicoactivas"]
    .filter(Boolean)
    .join(" y ");

  return (
    <section aria-label="Declaración de hoy" className="space-y-4 border border-panel-linea rounded-lg p-4 text-sm">
      <h3 className="font-semibold text-white">Declaración de hoy</h3>
      <div role="status">
        {estado === "ADMITIDO" && (
          <p className="text-sm text-green-200">
            {esPersonal ? "Declaró que no consumió alcohol ni sustancias." : "Listo. Tu respuesta vale solo por hoy: ya puedes mostrar tu código."}
            {esPersonal && salud.declaradoPorPersonal && " La registró administración."}
          </p>
        )}
        {estado === "NO_ADMITIDO" && (
          <p className="text-sm text-amber-200">
            {esPersonal
              ? `No se admite en la capacitación: declaró consumo de ${consumos} en las últimas 24 horas.`
              : "Por seguridad, hoy no puedes ingresar a la capacitación. Comunícate con ECM para saber qué hacer."}
          </p>
        )}
        {estado === "PENDIENTE" && (
          <p className="text-sm text-panel-texto">
            {esPersonal
              ? "Hoy no ha respondido. Sin esta respuesta el instructor no puede registrar la asistencia."
              : "Respóndela el día de la capacitación, antes de mostrar tu código. Si consumiste, por seguridad no podrás ingresar."}
          </p>
        )}
      </div>

      {(estado === "PENDIENTE" || corrigiendo) && (
        <form onSubmit={enviar} noValidate>
          <fieldset disabled={guardando} className="min-w-0 space-y-4">
            <SiNo pregunta="¿Consumió alcohol en las últimas 24 horas?" valor={alcohol} onCambio={setAlcohol} />
            <SiNo
              pregunta="¿Consumió sustancias psicoactivas en las últimas 24 horas?"
              valor={sustancias}
              onCambio={setSustancias}
            />
            <Problema>{error}</Problema>
            <div className="flex justify-end">
              <BotonGuardar guardando={guardando}>Guardar declaración</BotonGuardar>
            </div>
          </fieldset>
        </form>
      )}
      {estado !== "PENDIENTE" && !corrigiendo && (esPersonal || estado === "ADMITIDO") && (
        <button
          type="button"
          onClick={() => setCorrigiendo(true)}
          className="text-panel-menta underline underline-offset-4 hover:brightness-110"
        >
          Corregir respuesta
        </button>
      )}
    </section>
  );
}

import { useState } from "react";
import { UserCheck } from "lucide-react";
import { toast } from "sonner@2.0.3";
import { Button } from "./ui/button";
import { mensaje } from "./CamposFicha";
import type { Inscripcion } from "../models/curso";
import { codigoQR } from "../models/reglas";
import { cursosService } from "../services/cursosService";

interface AsistenciaManualProps {
  inscripcion: Inscripcion;
  onRegistrada: (inscripcion: Inscripcion) => void;
}

/** Administración recibe a quien no usa la aplicación: le hace la pregunta en persona y registra la asistencia. */
export function AsistenciaManual({ inscripcion, onRegistrada }: AsistenciaManualProps) {
  const [preguntando, setPreguntando] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const registrar = async () => {
    setGuardando(true);
    try {
      onRegistrada(await cursosService.registrarAsistenciaQR(codigoQR(inscripcion)));
      toast.success("Asistencia registrada", { description: inscripcion.nombreUsuario });
    } catch (e) {
      toast.error("No se registró la asistencia", { description: mensaje(e) });
      setPreguntando(false);
    } finally {
      setGuardando(false);
    }
  };

  if (!preguntando) {
    return (
      <Button
        size="sm"
        variant="outline"
        aria-label={`Registrar la asistencia de ${inscripcion.nombreUsuario}`}
        onClick={() => setPreguntando(true)}
      >
        <UserCheck className="w-4 h-4" /> Registrar asistencia
      </Button>
    );
  }
  return (
    <div role="group" aria-label="Confirmar asistencia" className="basis-full flex flex-wrap items-center justify-end gap-2">
      <p className="text-sm text-amber-200">
        ¿Confirmó en persona que no consumió alcohol ni sustancias en las últimas 24 horas?
      </p>
      <Button size="sm" variant="outline" disabled={guardando} onClick={() => setPreguntando(false)}>
        Cancelar
      </Button>
      <Button size="sm" disabled={guardando} onClick={registrar}>
        Sí, registrar
      </Button>
    </div>
  );
}

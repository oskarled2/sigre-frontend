import { useEffect, useState } from "react";
import { Download, QrCode } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";
import { codigoQR } from "../models/reglas";
import { qrSvg } from "../lib/qr";
import { formatDateLong } from "../lib/dates";
import { inscripcionActiva, type Inscripcion } from "../models/curso";
import type { Salud } from "../models/ficha";
import { fichaService } from "../services/fichaService";
import { Problema, mensaje } from "./CamposFicha";
import { DeclaracionConsumo } from "./DeclaracionConsumo";

interface MiQRDialogProps {
  inscripcion: Inscripcion;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** RF-03: código QR que el participante presenta en la pista para registrar la asistencia. */
export function MiQRDialog({ inscripcion, open, onOpenChange }: MiQRDialogProps) {
  const codigo = codigoQR(inscripcion);
  const svg = qrSvg(codigo);

  const descargar = () => {
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${codigo}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <QrCode className="w-5 h-5 text-panel-menta" /> Mi código de asistencia
          </DialogTitle>
          <DialogDescription>
            {inscripcion.nombreCurso} · inicia el {formatDateLong(inscripcion.fechaInicioCurso)}
          </DialogDescription>
        </DialogHeader>
        {!inscripcion.asistencia && inscripcionActiva(inscripcion) && <Declaracion inscripcion={inscripcion} />}
        <div
          className="mx-auto w-56 h-56 bg-panel-tarjeta p-2 rounded-lg border"
          role="img"
          aria-label={`Código QR ${codigo}`}
          dangerouslySetInnerHTML={{ __html: svg }}
        />
        <p className="text-center font-mono text-sm text-white">{codigo}</p>
        {inscripcion.asistencia ? (
          <p className="text-center text-sm font-medium text-green-200">Asistencia registrada</p>
        ) : (
          <p className="text-center text-sm text-panel-texto">El instructor lo lee al llegar a la pista.</p>
        )}
        <Button variant="outline" onClick={descargar}>
          <Download className="w-4 h-4" /> Descargar QR
        </Button>
      </DialogContent>
    </Dialog>
  );
}

/** Declaración que el instructor necesita para registrar la asistencia. */
function Declaracion({ inscripcion }: { inscripcion: Inscripcion }) {
  // undefined: cargando; null: no ha autorizado el uso de sus datos de salud
  const [salud, setSalud] = useState<Salud | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [vez, setVez] = useState(0);

  useEffect(() => {
    let vigente = true;
    setError(null);
    fichaService
      .obtenerSalud(inscripcion)
      .then((s) => vigente && setSalud(s))
      .catch((e) => vigente && setError(mensaje(e)));
    return () => {
      vigente = false;
    };
  }, [inscripcion.id, vez]); // eslint-disable-line react-hooks/exhaustive-deps

  if (error) {
    return (
      <div className="space-y-3">
        <Problema>{error}</Problema>
        <Button variant="outline" size="sm" onClick={() => setVez((v) => v + 1)}>
          Reintentar
        </Button>
      </div>
    );
  }
  if (salud === undefined) return <p className="text-sm text-panel-texto">Cargando…</p>;
  if (salud === null) {
    return (
      <p className="text-sm text-amber-200">
        Antes de ingresar debes declarar si consumiste alcohol o sustancias. Para hacerlo aquí, llena primero la sección
        Salud de tu ficha de inscripción. Si prefieres no usar la aplicación, pasa por administración al llegar.
      </p>
    );
  }
  return <DeclaracionConsumo inscripcion={inscripcion} salud={salud} esPersonal={false} onSalud={setSalud} />;
}

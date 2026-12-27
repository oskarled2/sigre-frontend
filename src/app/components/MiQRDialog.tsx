import { Download, QrCode } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";
import { codigoQR } from "../models/reglas";
import { qrSvg } from "../lib/qr";
import { formatDateLong } from "../lib/dates";
import type { Inscripcion } from "../models/curso";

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
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <QrCode className="w-5 h-5 text-panel-menta" /> Mi código de asistencia
          </DialogTitle>
          <DialogDescription>
            {inscripcion.nombreCurso} · inicia el {formatDateLong(inscripcion.fechaInicioCurso)}
          </DialogDescription>
        </DialogHeader>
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
          <p className="text-center text-sm text-panel-texto">Muéstralo al instructor al llegar a la pista.</p>
        )}
        <Button variant="outline" onClick={descargar}>
          <Download className="w-4 h-4" /> Descargar QR
        </Button>
      </DialogContent>
    </Dialog>
  );
}

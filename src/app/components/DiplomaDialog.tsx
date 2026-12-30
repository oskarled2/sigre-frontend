import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner@2.0.3";
import { Button } from "./ui/button";
import { VentanaCertificado } from "./VentanaCertificado";
import { VistaDiploma } from "./Diploma";
import { descargarDiploma } from "../lib/diplomaPdf";
import type { DatosDiploma } from "../models/diploma";
import { cursosService } from "../services/cursosService";
import { usaBackend } from "../services/http";

interface DiplomaDialogProps {
  /** Inscripción aprobada, o los datos de una muestra para ver el diseño antes de que haya certificados. */
  diploma: number | DatosDiploma;
  onCerrar: () => void;
}

/** Vista previa y descarga de un diploma. */
export function DiplomaDialog({ diploma, onCerrar }: DiplomaDialogProps) {
  const esMuestra = typeof diploma !== "number";
  const [datos, setDatos] = useState<DatosDiploma | null>(esMuestra ? diploma : null);
  const [error, setError] = useState<string | null>(null);
  const [descargando, setDescargando] = useState(false);
  const aviso = esMuestra ? "MUESTRA · SIN VALIDEZ" : usaBackend ? undefined : "DEMOSTRACIÓN · SIN VALIDEZ";

  useEffect(() => {
    if (typeof diploma !== "number") return;
    let vigente = true;
    cursosService
      .diploma(diploma)
      .then((d) => vigente && setDatos(d))
      .catch((e) => vigente && setError(e instanceof Error ? e.message : "No se pudo cargar el diploma"));
    return () => {
      vigente = false;
    };
  }, [diploma]);

  const descargar = async () => {
    setDescargando(true);
    try {
      const archivo = await descargarDiploma(datos!, aviso);
      toast.success("Diploma descargado", { description: archivo });
    } catch {
      toast.error("No se pudo generar el PDF. Inténtalo de nuevo");
    } finally {
      setDescargando(false);
    }
  };

  return (
    <VentanaCertificado
      titulo={esMuestra ? "Muestra del diploma" : "Diploma"}
      descripcion={datos ? `${datos.nombreParticipante} · ${datos.nombreCurso}` : "Vista previa"}
      colorBarra="from-panel-tinta to-panel-linea"
      onClose={onCerrar}
    >
      <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 bg-white/10">
        {error && <p role="alert" className="text-red-300">{error}</p>}
        {!error && !datos && <p className="text-panel-texto">Cargando diploma…</p>}
        {datos && (
          <div className="mx-auto max-w-5xl">
            <VistaDiploma datos={datos} aviso={aviso} />
          </div>
        )}
      </div>
      <div className="flex justify-end gap-3 px-6 py-4 border-t bg-white/5">
        <Button variant="outline" onClick={onCerrar}>Cerrar</Button>
        <Button
          className="bg-gradient-to-r from-panel-menta to-panel-cian text-panel-tinta hover:brightness-110"
          disabled={!datos || descargando}
          onClick={descargar}
        >
          <Download className="w-4 h-4" /> {descargando ? "Generando…" : "Descargar PDF"}
        </Button>
      </div>
    </VentanaCertificado>
  );
}

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner@2.0.3";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog";
import { Textarea } from "./ui/textarea";
import { cn } from "./ui/utils";
import { Campo, Problema, mensaje } from "./CamposFicha";
import { GRADIENTE } from "../lib/panel";
import type { Inscripcion } from "../models/curso";
import type { Documento, Requisito } from "../models/documento";
import type { Ficha } from "../models/ficha";
import { fichaService } from "../services/fichaService";

interface DocumentoDialogProps {
  inscripcion: Inscripcion;
  requisito: Requisito;
  documento: Documento;
  puedeRevisar: boolean;
  onRevisado: (ficha: Ficha) => void;
  onCerrar: () => void;
}

/** Muestra el archivo; administración lo aprueba o pide corregirlo después de verlo. */
export function DocumentoDialog({ inscripcion, requisito, documento, puedeRevisar, onRevisado, onCerrar }: DocumentoDialogProps) {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [corrigiendo, setCorrigiendo] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    let vigente = true;
    let creada: string | null = null;
    fichaService
      .descargarDocumento(inscripcion, requisito.codigo)
      .then((archivo) => {
        if (!vigente) return;
        creada = URL.createObjectURL(archivo);
        setUrl(creada);
      })
      .catch((e) => vigente && setError(mensaje(e)));
    return () => {
      vigente = false;
      if (creada) URL.revokeObjectURL(creada);
    };
  }, [inscripcion.id, requisito.codigo, documento.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const revisar = async (motivoCorreccion: string | null) => {
    if (motivoCorreccion === "") return setError("Escribe qué debe corregir el participante");
    setError(null);
    setGuardando(true);
    try {
      const ficha = await fichaService.revisarDocumento(inscripcion, requisito.codigo, documento.id, motivoCorreccion);
      toast.success(motivoCorreccion === null ? "Documento aprobado" : "Se pidió corregir el documento");
      onRevisado(ficha);
    } catch (e) {
      setError(mensaje(e));
      setGuardando(false);
    }
  };

  return (
    <Dialog open onOpenChange={(v) => !v && onCerrar()}>
      <DialogContent className="sm:max-w-3xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="pr-6 leading-snug">{requisito.descripcion}</DialogTitle>
          <DialogDescription>{inscripcion.nombreUsuario}</DialogDescription>
        </DialogHeader>

        {!url && !error && <p className="text-sm text-panel-texto">Cargando…</p>}
        {url &&
          (documento.tipo === "PDF" ? (
            <iframe src={url} title={requisito.descripcion} className="w-full h-[55vh] rounded border border-panel-linea bg-white" />
          ) : (
            <img src={url} alt={requisito.descripcion} className="max-w-full max-h-[55vh] mx-auto rounded object-contain" />
          ))}

        {corrigiendo && (
          <Campo label="Qué debe corregir">
            {(id) => (
              <Textarea
                id={id}
                autoFocus
                maxLength={300}
                placeholder="Por ejemplo: la foto está borrosa"
                value={motivo}
                onChange={(e) => {
                  setMotivo(e.target.value);
                  setError(null);
                }}
              />
            )}
          </Campo>
        )}
        <Problema>{error}</Problema>

        <div className="flex flex-wrap justify-end gap-2">
          {url && (
            <Button variant="outline" asChild>
              <a href={url} download={`${requisito.codigo.toLowerCase()}.${documento.tipo.toLowerCase()}`}>
                <Download className="w-4 h-4" /> Descargar
              </a>
            </Button>
          )}
          {puedeRevisar && url && (corrigiendo ? (
            <>
              <Button variant="outline" disabled={guardando} onClick={() => setCorrigiendo(false)}>
                Volver
              </Button>
              <Button className={cn(GRADIENTE, "text-panel-tinta hover:brightness-110")} disabled={guardando} onClick={() => revisar(motivo.trim())}>
                Pedir corrección
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" disabled={guardando} onClick={() => setCorrigiendo(true)}>
                Pedir corregir
              </Button>
              {documento.estado !== "APROBADO" && (
                <Button className={cn(GRADIENTE, "text-panel-tinta hover:brightness-110")} disabled={guardando} onClick={() => revisar(null)}>
                  Aprobar
                </Button>
              )}
            </>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

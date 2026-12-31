import { useRef, useState } from "react";
import { Eye, Trash2, Upload } from "lucide-react";
import { toast } from "sonner@2.0.3";
import { Button } from "./ui/button";
import { cn } from "./ui/utils";
import { Problema, mensaje } from "./CamposFicha";
import { DocumentoDialog } from "./DocumentoDialog";
import { formatDateShort } from "../lib/dates";
import type { Inscripcion } from "../models/curso";
import {
  FORMATOS_ACEPTADOS,
  errorArchivo,
  estadoRequisito,
  permisosDocumento,
  tamanoLegible,
  type Requisito,
} from "../models/documento";
import type { Ficha } from "../models/ficha";
import { fichaService } from "../services/fichaService";

interface PanelDocumentosProps {
  inscripcion: Inscripcion;
  ficha: Ficha;
  esPersonal: boolean;
  soloLectura: boolean;
  onFicha: (ficha: Ficha) => void;
}

/** Documentos que pide el curso: el participante los sube y administración los revisa. */
export function PanelDocumentos({ inscripcion, ficha, esPersonal, soloLectura, onFicha }: PanelDocumentosProps) {
  const [error, setError] = useState<{ codigo: string; texto: string } | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [borrando, setBorrando] = useState<string | null>(null);
  const [viendo, setViendo] = useState<Requisito | null>(null);
  const selector = useRef<HTMLInputElement>(null);
  const destino = useRef("");
  const { requisitos, saludRegistrada } = ficha;
  const recibidos = requisitos.filter((r) => r.entregado).map((r) => r.codigo);

  if (requisitos.length === 0) return <p className="text-sm text-panel-texto">Este curso no pide documentos.</p>;

  const hacer = async (codigo: string, accion: () => Promise<Ficha>, exito?: string) => {
    setError(null);
    setOcupado(codigo);
    try {
      onFicha(await accion());
      if (exito) toast.success(exito);
    } catch (e) {
      setError({ codigo, texto: mensaje(e) });
    } finally {
      setOcupado(null);
      setBorrando(null);
    }
  };

  const elegir = (codigo: string) => {
    destino.current = codigo;
    selector.current?.click();
  };
  const subir = (archivo: File) => {
    const codigo = destino.current;
    const problema = errorArchivo(archivo);
    if (problema) return setError({ codigo, texto: problema });
    hacer(codigo, () => fichaService.subirDocumento(inscripcion, codigo, archivo, esPersonal), "Documento cargado");
  };
  const marcar = (codigo: string, entregado: boolean) =>
    hacer(codigo, () =>
      fichaService.marcarRequisitos(inscripcion, entregado ? [...recibidos, codigo] : recibidos.filter((c) => c !== codigo)),
    );

  return (
    <div className="space-y-4">
      <p className="text-sm text-panel-texto">
        {recibidos.length} de {requisitos.length} documentos recibidos.
        {!soloLectura && " Se aceptan PDF y fotos JPG o PNG de hasta 10 MB."}
      </p>
      <input
        ref={selector}
        type="file"
        accept={FORMATOS_ACEPTADOS}
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
        onChange={(e) => {
          const archivo = e.target.files?.[0];
          e.target.value = ""; // permite elegir otra vez el mismo archivo
          if (archivo) subir(archivo);
        }}
      />
      <ul className="divide-y divide-panel-linea">
        {requisitos.map((r) => {
          const puede = permisosDocumento(r, { esPersonal, soloLectura, saludRegistrada });
          const estado = estadoRequisito(r);
          const { documento } = r;
          return (
            <li key={r.codigo} className="py-3 space-y-2 text-sm">
              <div className="flex items-start justify-between gap-4">
                <span className="min-w-0 text-white">{r.descripcion}</span>
                <span className={cn("shrink-0", estado.color)}>{estado.texto}</span>
              </div>
              {documento && (
                <p className="text-panel-texto">
                  {documento.tipo} · {tamanoLegible(documento.tamano)} · cargado el {formatDateShort(documento.fechaCarga)}
                </p>
              )}
              {documento?.motivo && <p className="text-amber-200 break-words">Qué corregir: {documento.motivo}</p>}
              {puede.faltaAutorizacion && (
                <p className="text-panel-texto">
                  Tiene datos de salud. Para subirlo, primero guarda la sección Salud con {esPersonal ? "la" : "tu"} autorización.
                </p>
              )}

              {borrando === r.codigo ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-white">¿Borrar este archivo? No se puede recuperar.</span>
                  <Button size="sm" variant="outline" disabled={ocupado !== null} onClick={() => setBorrando(null)}>
                    Conservarlo
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-red-400/40 text-red-300 hover:bg-red-400/10"
                    disabled={ocupado !== null}
                    onClick={() =>
                      hacer(r.codigo, () => fichaService.eliminarDocumento(inscripcion, r.codigo), "Documento borrado")
                    }
                  >
                    Borrar
                  </Button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  {documento && (
                    <Button
                      size="sm"
                      variant="outline"
                      aria-label={`${puede.revisar && documento.estado === "PENDIENTE" ? "Revisar" : "Ver"}: ${r.descripcion}`}
                      onClick={() => setViendo(r)}
                    >
                      <Eye className="w-4 h-4" /> {puede.revisar && documento.estado === "PENDIENTE" ? "Revisar" : "Ver"}
                    </Button>
                  )}
                  {puede.subir && (
                    <Button
                      size="sm"
                      variant="outline"
                      aria-label={`${documento ? "Cambiar" : "Subir"}: ${r.descripcion}`}
                      disabled={ocupado !== null}
                      onClick={() => elegir(r.codigo)}
                    >
                      <Upload className="w-4 h-4" /> {ocupado === r.codigo ? "Guardando…" : documento ? "Cambiar" : "Subir"}
                    </Button>
                  )}
                  {puede.borrar && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-red-300 hover:bg-red-400/10"
                      aria-label={`Borrar: ${r.descripcion}`}
                      disabled={ocupado !== null}
                      onClick={() => setBorrando(r.codigo)}
                    >
                      <Trash2 className="w-4 h-4" /> Borrar
                    </Button>
                  )}
                  {puede.marcarEnPapel && (
                    <label className="flex items-center gap-2 py-1 cursor-pointer text-white">
                      <input
                        type="checkbox"
                        aria-label={`Recibido en papel: ${r.descripcion}`}
                        className="w-4 h-4 accent-panel-menta"
                        checked={r.entregado}
                        disabled={ocupado !== null}
                        onChange={(e) => marcar(r.codigo, e.target.checked)}
                      />
                      Recibido en papel
                    </label>
                  )}
                </div>
              )}
              {error?.codigo === r.codigo && <Problema>{error.texto}</Problema>}
            </li>
          );
        })}
      </ul>

      {viendo?.documento && (
        <DocumentoDialog
          inscripcion={inscripcion}
          requisito={viendo}
          documento={viendo.documento}
          puedeRevisar={esPersonal && !soloLectura}
          onRevisado={(f) => {
            setViendo(null);
            onFicha(f);
          }}
          onCerrar={() => setViendo(null)}
        />
      )}
    </div>
  );
}

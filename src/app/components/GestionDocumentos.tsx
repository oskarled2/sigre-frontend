import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "./ui/button";
import { FichaDialog } from "./FichaDialog";
import { mensaje } from "./CamposFicha";
import { formatDateShort } from "../lib/dates";
import type { UserRole } from "../lib/roles";
import type { Pagina } from "../models/cuenta";
import type { Inscripcion } from "../models/curso";
import type { DocumentosPendientes } from "../models/documento";
import { fichaService } from "../services/fichaService";

const POR_PAGINA = 10;

/** Inscripciones con documentos por revisar. */
export function GestionDocumentos({ role }: { role: UserRole }) {
  const [pagina, setPagina] = useState(0);
  const [datos, setDatos] = useState<Pagina<DocumentosPendientes> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [revisando, setRevisando] = useState<Inscripcion | null>(null);
  const ultimaCarga = useRef(0);

  const cargar = useCallback(async () => {
    const carga = ++ultimaCarga.current;
    try {
      const nueva = await fichaService.documentosPendientes(pagina, POR_PAGINA);
      if (carga !== ultimaCarga.current) return;
      if (nueva.elementos.length === 0 && pagina > 0) return setPagina(pagina - 1); // se revisó la última de esta página
      setDatos(nueva);
      setError(null);
    } catch (e) {
      if (carga === ultimaCarga.current) setError(mensaje(e));
    }
  }, [pagina]);

  useEffect(() => {
    cargar();
    return () => {
      ultimaCarga.current++;
    };
  }, [cargar]);

  return (
    <div className="p-4 sm:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-white">Documentos</h1>
          <p className="mt-2 text-panel-texto">
            Lo que subieron los participantes y falta revisar, primero lo que lleva más tiempo esperando.
          </p>
        </div>

        {error && (
          <p role="alert" className="text-sm text-red-300">
            {error}{" "}
            <button className="font-semibold underline" onClick={cargar}>
              Reintentar
            </button>
          </p>
        )}
        {!datos && !error && <p className="text-panel-texto">Cargando…</p>}

        {datos && (
          <ul className="bg-panel-tarjeta rounded-xl border border-panel-linea divide-y divide-panel-linea">
            {datos.elementos.length === 0 && (
              <li className="p-8 text-center text-panel-texto">No hay documentos por revisar</li>
            )}
            {datos.elementos.map(({ inscripcion, pendientes, desde }) => (
              <li key={inscripcion.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium text-white break-words">{inscripcion.nombreUsuario}</p>
                  <p className="text-sm text-panel-texto break-words">
                    {inscripcion.nombreCurso} · inicia el {formatDateShort(inscripcion.fechaInicioCurso)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-sm">
                  <span className="text-panel-texto">
                    {pendientes === 1 ? "1 documento" : `${pendientes} documentos`} · desde el {formatDateShort(desde)}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label={`Revisar los documentos de ${inscripcion.nombreUsuario}`}
                    onClick={() => setRevisando(inscripcion)}
                  >
                    Revisar
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {datos && datos.totalPaginas > 1 && (
          <div className="flex items-center justify-center gap-4 text-sm text-panel-texto">
            <Button size="sm" variant="outline" disabled={pagina === 0} onClick={() => setPagina(pagina - 1)}>
              Anterior
            </Button>
            Página {pagina + 1} de {datos.totalPaginas}
            <Button size="sm" variant="outline" disabled={pagina + 1 >= datos.totalPaginas} onClick={() => setPagina(pagina + 1)}>
              Siguiente
            </Button>
          </div>
        )}
      </div>

      {revisando && (
        <FichaDialog
          inscripcion={revisando}
          role={role}
          inicial="documentos"
          onCerrar={() => {
            setRevisando(null);
            cargar();
          }}
        />
      )}
    </div>
  );
}

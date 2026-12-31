import { useCallback, useEffect, useRef, useState } from "react";
import { Award, Download, PencilRuler, Search } from "lucide-react";
import { toast } from "sonner@2.0.3";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { cn } from "./ui/utils";
import { CertificateDesigner } from "./CertificateDesigner";
import { DiplomaDialog } from "./DiplomaDialog";
import { formatDateShort, todayISO } from "../lib/dates";
import {
  certificadosACsv,
  estadoCertificado,
  type CertificadoEmitido,
  type EstadoCertificado,
} from "../models/certificado";
import type { Pagina } from "../models/cuenta";
import { cursosService } from "../services/cursosService";
import { usaBackend } from "../services/http";
import type { SessionUser } from "../lib/roles";

const POR_PAGINA = 10;
const ESPERA_BUSQUEDA = 300;

const COLOR: Record<EstadoCertificado, string> = {
  Vigente: "bg-green-400/20 text-green-200",
  Vencido: "bg-amber-400/20 text-amber-200",
  Alterado: "bg-red-400/20 text-red-200",
};

const VIGENCIAS: { texto: string; vigente?: boolean }[] = [
  { texto: "Todos" },
  { texto: "Vigentes", vigente: true },
  { texto: "Vencidos", vigente: false },
];

const mensaje = (e: unknown) => (e instanceof Error ? e.message : "Ocurrió un error. Inténtalo de nuevo");

/** Certificados emitidos por SIGRE: el administrador ve todos y el instructor, los de sus cursos. */
export function GestionCertificados({ user }: { user: SessionUser }) {
  const [texto, setTexto] = useState("");
  const [filtro, setFiltro] = useState<{ buscar: string; vigente?: boolean; pagina: number }>({ buscar: "", pagina: 0 });
  const [datos, setDatos] = useState<Pagina<CertificadoEmitido> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [viendo, setViendo] = useState<number | null>(null);
  const [disenando, setDisenando] = useState(false);
  const [exportando, setExportando] = useState(false);
  const ultimaCarga = useRef(0);

  const cargar = useCallback(async () => {
    // Las respuestas pueden llegar en desorden mientras se escribe: solo vale la última
    const carga = ++ultimaCarga.current;
    try {
      const pagina = await cursosService.certificados({ ...filtro, tamano: POR_PAGINA }, user.idInstructor);
      if (carga !== ultimaCarga.current) return;
      setDatos(pagina);
      setError(null);
    } catch (e) {
      if (carga !== ultimaCarga.current) return;
      setDatos(null); // no dejar a la vista resultados de otra búsqueda
      setError(mensaje(e));
    }
  }, [filtro, user.idInstructor]);

  useEffect(() => {
    cargar();
    return () => {
      ultimaCarga.current++;
    };
  }, [cargar]);

  useEffect(() => {
    const espera = setTimeout(
      () => setFiltro((f) => (f.buscar === texto.trim() ? f : { ...f, buscar: texto.trim(), pagina: 0 })),
      ESPERA_BUSQUEDA,
    );
    return () => clearTimeout(espera);
  }, [texto]);

  const exportar = async () => {
    setExportando(true);
    try {
      // Sin repetidos: si se emite uno mientras se descarga, las páginas se corren
      const todos = new Map<string, CertificadoEmitido>();
      let totalPaginas = 1;
      for (let pagina = 0; pagina < totalPaginas; pagina++) {
        const r = await cursosService.certificados({ ...filtro, pagina, tamano: 100 }, user.idInstructor);
        r.elementos.forEach((c) => todos.set(c.numero, c));
        totalPaginas = r.totalPaginas;
      }
      const url = URL.createObjectURL(new Blob([certificadosACsv([...todos.values()])], { type: "text/csv;charset=utf-8" }));
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = `Certificados_${todayISO()}.csv`;
      enlace.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success("Listado exportado", { description: enlace.download });
    } catch (e) {
      toast.error("No se pudo exportar el listado", { description: mensaje(e) });
    } finally {
      setExportando(false);
    }
  };

  return (
    <div className="p-4 sm:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-3xl font-bold text-white">Certificados</h1>
            <p className="mt-2 text-panel-texto">
              Se emiten solos cuando un participante aprueba.{" "}
              {user.role === "instructor" ? "Aquí están los de tus cursos." : "Aquí están los de todos los cursos."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setDisenando(true)}>
              <PencilRuler className="w-4 h-4" /> Diseñar borrador
            </Button>
            <Button variant="outline" disabled={exportando || !datos?.total} onClick={exportar}>
              <Download className="w-4 h-4" /> {exportando ? "Exportando…" : "Exportar listado"}
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full max-w-md">
            <Search aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-panel-texto" />
            <Input
              type="search"
              aria-label="Buscar certificados"
              placeholder={usaBackend ? "Participante, documento, curso o número" : "Participante, curso o número"}
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              className="pl-10"
            />
          </div>
          <div role="group" aria-label="Vigencia" className="flex gap-1">
            {VIGENCIAS.map((v) => (
              <Button
                key={v.texto}
                size="sm"
                variant={filtro.vigente === v.vigente ? "default" : "outline"}
                aria-pressed={filtro.vigente === v.vigente}
                onClick={() => setFiltro((f) => ({ ...f, vigente: v.vigente, pagina: 0 }))}
              >
                {v.texto}
              </Button>
            ))}
          </div>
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
          <>
            <p role="status" className="text-sm text-panel-texto">
              {datos.total === 1 ? "1 certificado" : `${datos.total} certificados`}
            </p>
            <ul className="bg-panel-tarjeta rounded-xl border border-panel-linea divide-y divide-panel-linea">
              {datos.elementos.length === 0 && (
                <li className="p-8 text-center text-panel-texto">
                  {filtro.buscar || filtro.vigente !== undefined
                    ? "No hay certificados con esa búsqueda"
                    : "Todavía no hay certificados emitidos"}
                </li>
              )}
              {datos.elementos.map((c) => {
                const estado = estadoCertificado(c);
                return (
                  <li
                    key={c.numero}
                    className="p-4 grid gap-3 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] md:items-center"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-white break-words">
                        {c.nombreUsuario}{" "}
                        <Badge variant="secondary" className={COLOR[estado]}>
                          {estado}
                        </Badge>
                      </p>
                      <p className="text-sm text-panel-texto break-words">
                        {c.nombreCurso} · {c.nombreInstructor}
                      </p>
                      {!c.integro && (
                        <p className="text-sm text-red-200">
                          Sus datos cambiaron después de emitirlo. No se puede generar el diploma.
                        </p>
                      )}
                    </div>
                    <div className="text-sm min-w-0">
                      <p className="font-mono text-white break-words">{c.numero}</p>
                      <p className={cn(c.vigente ? "text-panel-texto" : "text-amber-200")}>
                        Expedido el {formatDateShort(c.fechaExpedicion)} · {c.vigente ? "vence" : "venció"} el{" "}
                        {formatDateShort(c.fechaVencimiento)} · nota {c.notaDefinitiva.toFixed(2)}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!c.integro}
                      aria-label={`Ver el diploma de ${c.nombreUsuario}`}
                      onClick={() => setViendo(c.idInscripcion)}
                    >
                      <Award className="w-4 h-4" /> Diploma
                    </Button>
                  </li>
                );
              })}
            </ul>
            {datos.totalPaginas > 1 && (
              <nav aria-label="Páginas" className="flex items-center justify-between gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={filtro.pagina === 0}
                  onClick={() => setFiltro((f) => ({ ...f, pagina: f.pagina - 1 }))}
                >
                  Anterior
                </Button>
                <span className="text-sm text-panel-texto">
                  Página {datos.pagina + 1} de {datos.totalPaginas}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={filtro.pagina + 1 >= datos.totalPaginas}
                  onClick={() => setFiltro((f) => ({ ...f, pagina: f.pagina + 1 }))}
                >
                  Siguiente
                </Button>
              </nav>
            )}
          </>
        )}
      </div>

      {viendo !== null && <DiplomaDialog diploma={viendo} onCerrar={() => setViendo(null)} />}
      <CertificateDesigner open={disenando} onOpenChange={setDisenando} />
    </div>
  );
}

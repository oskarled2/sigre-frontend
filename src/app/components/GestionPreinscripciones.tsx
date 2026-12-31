import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Copy, Search, Share2 } from "lucide-react";
import { toast } from "sonner@2.0.3";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog";
import { Input } from "./ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Textarea } from "./ui/textarea";
import { cn } from "./ui/utils";
import { Campo, Problema, mensaje } from "./CamposFicha";
import { CamposArl } from "./CamposPersona";
import { ClaveTemporalDialog } from "./ClaveTemporalDialog";
import { copiar } from "../lib/copiar";
import { formatDateLong, formatDateShort } from "../lib/dates";
import { GRADIENTE } from "../lib/panel";
import { qrSvg } from "../lib/qr";
import { nombreCompleto, type Pagina } from "../models/cuenta";
import { admiteInscripcion, type CursoEvento } from "../models/curso";
import { REGIMEN_LABEL } from "../models/ficha";
import {
  arlInicial,
  enlaceInscripcion,
  errorAprobacion,
  type EstadoPreinscripcion,
  type Preinscripcion,
} from "../models/preinscripcion";
import type { CuentaConClave } from "../services/cuentasService";
import { usaBackend } from "../services/http";
import { preinscripcionService } from "../services/preinscripcionService";

const POR_PAGINA = 10;
const ESPERA_BUSQUEDA = 300;

const ESTADOS: { valor: EstadoPreinscripcion; texto: string; vacio: string }[] = [
  { valor: "PENDIENTE", texto: "Por revisar", vacio: "No hay solicitudes por revisar" },
  { valor: "APROBADA", texto: "Aprobadas", vacio: "Todavía no hay solicitudes aprobadas" },
  { valor: "RECHAZADA", texto: "Rechazadas", vacio: "No hay solicitudes rechazadas" },
];

interface GestionPreinscripcionesProps {
  cursos: CursoEvento[];
  /** Al aprobar se ocupa un cupo: hay que refrescar los cursos. */
  onAprobada: () => void;
}

/** Solicitudes que llegan por el enlace público, para que la administración las apruebe o rechace. */
export function GestionPreinscripciones({ cursos, onAprobada }: GestionPreinscripcionesProps) {
  const [texto, setTexto] = useState("");
  const [filtro, setFiltro] = useState({ estado: "PENDIENTE" as EstadoPreinscripcion, buscar: "", pagina: 0 });
  const [datos, setDatos] = useState<Pagina<Preinscripcion> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [revisando, setRevisando] = useState<Preinscripcion | null>(null);
  const [entrega, setEntrega] = useState<CuentaConClave | null>(null);
  const [compartiendo, setCompartiendo] = useState(false);
  const ultimaCarga = useRef(0);

  const cargar = useCallback(async () => {
    // Las respuestas pueden llegar en desorden mientras se escribe: solo vale la última
    const carga = ++ultimaCarga.current;
    try {
      const pagina = await preinscripcionService.buscar({ ...filtro, tamano: POR_PAGINA });
      if (carga !== ultimaCarga.current) return;
      if (pagina.elementos.length === 0 && filtro.pagina > 0) {
        // Se revisó la última solicitud de esta página
        setFiltro((f) => ({ ...f, pagina: f.pagina - 1 }));
        return;
      }
      setDatos(pagina);
      setError(null);
    } catch (e) {
      if (carga !== ultimaCarga.current) return;
      setDatos(null); // no dejar a la vista resultados de otra búsqueda
      setError(mensaje(e));
    }
  }, [filtro]);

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

  const revisada = (cuentaNueva: CuentaConClave | null, aprobada: boolean) => {
    setRevisando(null);
    setEntrega(cuentaNueva);
    cargar();
    if (aprobada) onAprobada();
  };

  return (
    <div className="p-4 sm:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-3xl font-bold text-white">Preinscripciones</h1>
            <p className="mt-2 text-panel-texto">
              Solicitudes que llegan por el enlace de inscripción. Solo ocupan un cupo cuando las apruebas.
            </p>
          </div>
          <Button className={cn(GRADIENTE, "text-panel-tinta hover:brightness-110")} onClick={() => setCompartiendo(true)}>
            <Share2 className="w-4 h-4" /> Compartir enlace
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full max-w-md">
            <Search aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-panel-texto" />
            <Input
              type="search"
              aria-label="Buscar preinscripciones"
              placeholder="Nombre, documento o curso"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              className="pl-10"
            />
          </div>
          <div role="group" aria-label="Estado" className="flex flex-wrap gap-1">
            {ESTADOS.map((e) => (
              <Button
                key={e.valor}
                size="sm"
                variant={filtro.estado === e.valor ? "default" : "outline"}
                aria-pressed={filtro.estado === e.valor}
                onClick={() => {
                  setDatos(null);
                  setFiltro((f) => ({ ...f, estado: e.valor, pagina: 0 }));
                }}
              >
                {e.texto}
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
              {datos.total === 1 ? "1 solicitud" : `${datos.total} solicitudes`}
            </p>
            <ul className="bg-panel-tarjeta rounded-xl border border-panel-linea divide-y divide-panel-linea">
              {datos.elementos.length === 0 && (
                <li className="p-8 text-center text-panel-texto">
                  {filtro.buscar
                    ? "No hay solicitudes con esa búsqueda"
                    : ESTADOS.find((e) => e.valor === filtro.estado)?.vacio}
                </li>
              )}
              {datos.elementos.map((p) => (
                <li
                  key={p.id}
                  className="p-4 grid gap-3 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto] md:items-center"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-white break-words">{nombreCompleto(p)}</p>
                    <p className="text-sm text-panel-texto break-words">
                      {p.tipoDocumento} {p.numeroDocumento} · {p.telefono} · {p.correo}
                    </p>
                    {p.motivoRechazo && (
                      <p className="text-sm text-amber-200 break-words">Motivo: {p.motivoRechazo}</p>
                    )}
                  </div>
                  <div className="text-sm min-w-0">
                    <p className="text-white break-words">{p.nombreCurso}</p>
                    <p className="text-panel-texto">
                      Inicia el {formatDateShort(p.fechaInicioCurso)} ·{" "}
                      {p.fechaRevision
                        ? `revisada el ${formatDateShort(p.fechaRevision)}`
                        : `enviada el ${formatDateShort(p.fechaSolicitud)}`}
                    </p>
                  </div>
                  {p.estado === "PENDIENTE" && (
                    <Button
                      size="sm"
                      variant="outline"
                      aria-label={`Revisar la solicitud de ${nombreCompleto(p)}`}
                      onClick={() => setRevisando(p)}
                    >
                      Revisar
                    </Button>
                  )}
                </li>
              ))}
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

      {revisando && <Revision solicitud={revisando} onCerrar={() => setRevisando(null)} onRevisada={revisada} />}
      {entrega && <ClaveTemporalDialog entrega={entrega} onCerrar={() => setEntrega(null)} />}
      {compartiendo && <Compartir cursos={cursos} onCerrar={() => setCompartiendo(false)} />}
    </div>
  );
}

function Dato({ nombre, children }: { nombre: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-panel-texto">{nombre}</dt>
      <dd className="text-white break-words">{children || "—"}</dd>
    </div>
  );
}

interface RevisionProps {
  solicitud: Preinscripcion;
  onCerrar: () => void;
  onRevisada: (cuentaNueva: CuentaConClave | null, aprobada: boolean) => void;
}

function Revision({ solicitud: p, onCerrar, onRevisada }: RevisionProps) {
  const [arl, setArl] = useState(() => arlInicial(p));
  const [rechazando, setRechazando] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const { datos: d, cuentaExistente: cuenta } = p;

  const ejecutar = async (accion: () => Promise<void>) => {
    setError(null);
    setOcupado(true);
    try {
      await accion();
    } catch (e) {
      setError(mensaje(e));
      setOcupado(false);
    }
  };

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const problema = rechazando ? (motivo.trim() ? null : "Escribe el motivo del rechazo") : errorAprobacion(p, arl);
    setError(problema);
    if (problema) return;
    ejecutar(async () => {
      if (rechazando) {
        await preinscripcionService.rechazar(p.id, motivo.trim());
        toast.success("Solicitud rechazada", { description: `Avísale a ${p.nombre}: SIGRE no envía correos.` });
        onRevisada(null, false);
        return;
      }
      // Sin ARL exigida no se envía: el nombre adelantado del formulario no es una cobertura comprobada
      const { cuentaNueva } = await preinscripcionService.aprobar(p.id, p.requiereArl ? arl : null);
      toast.success(`Solicitud de ${nombreCompleto(p)} aprobada`, {
        description: usaBackend
          ? "La inscripción quedó pendiente de pago."
          : "En la demostración no se crea la cuenta ni la inscripción.",
      });
      onRevisada(cuentaNueva, true);
    });
  };

  return (
    <Dialog open onOpenChange={(abierto) => !abierto && !ocupado && onCerrar()}>
      <DialogContent
        className="sm:max-w-2xl max-h-[90vh] overflow-y-auto"
        onOpenAutoFocus={(e) => {
          // Empezar arriba: el primer campo es la ARL y en el celular dejaría los datos fuera de vista
          e.preventDefault();
          (e.currentTarget as HTMLElement).focus();
        }}
      >
        <DialogHeader>
          <DialogTitle>{nombreCompleto(p)}</DialogTitle>
          <DialogDescription>
            {p.nombreCurso} · inicia el {formatDateLong(p.fechaInicioCurso)}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={enviar} noValidate className="min-w-0 space-y-6">
          {cuenta && (
            <div className="rounded-lg border border-amber-400/40 bg-amber-400/10 p-4 text-sm text-amber-200">
              <p className="font-semibold">Este documento ya tiene una cuenta</p>
              <p className="break-words">
                Es de {cuenta.nombre} ({cuenta.correo}). Comprueba que sea la misma persona. Al aprobar se usa esa cuenta y
                no se cambian su nombre ni su correo.
              </p>
            </div>
          )}

          <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
            <Dato nombre="Documento">
              {p.tipoDocumento} {p.numeroDocumento}
            </Dato>
            <Dato nombre="Correo">{p.correo}</Dato>
            <Dato nombre="Teléfono">{p.telefono}</Dato>
            {d && (
              <>
                <Dato nombre="Fecha de nacimiento">{d.fechaNacimiento && formatDateLong(d.fechaNacimiento)}</Dato>
                <Dato nombre="Empresa">{d.empresa}</Dato>
                <Dato nombre="Cargo">{d.cargo}</Dato>
                <Dato nombre="Área de trabajo">{d.areaTrabajo}</Dato>
                <Dato nombre="Sector económico">{d.sector}</Dato>
                <Dato nombre="Nivel educativo">{d.nivelEducativo}</Dato>
                <Dato nombre="Sabe leer y escribir">{d.leeYEscribe ? "Sí" : "No"}</Dato>
                <Dato nombre="EPS">
                  {d.eps}
                  {d.regimen && ` · ${REGIMEN_LABEL[d.regimen]}`}
                </Dato>
                <Dato nombre="ARL">{d.arl}</Dato>
                <Dato nombre="Fondo de pensiones">{d.afp}</Dato>
                <Dato nombre="Contacto de emergencia">
                  {d.contactoEmergencia} · {d.telefonoEmergencia}
                </Dato>
              </>
            )}
          </dl>

          {rechazando ? (
            <Campo label="Motivo del rechazo">
              {(id) => (
                <>
                  <Textarea
                    id={id}
                    autoFocus
                    maxLength={300}
                    value={motivo}
                    aria-describedby={`${id}-ayuda`}
                    onChange={(e) => setMotivo(e.target.value)}
                  />
                  <p id={`${id}-ayuda`} className="text-sm text-panel-texto">
                    Solo lo ve la administración. No escribas datos de salud.
                  </p>
                </>
              )}
            </Campo>
          ) : (
            p.requiereArl && (
              <fieldset className="min-w-0 space-y-4">
                <legend className="font-semibold text-white">ARL comprobada</legend>
                <p className="text-sm text-panel-texto">
                  Este curso exige nivel V y cobertura durante todas sus fechas. Escribe lo que dice el soporte de la ARL.
                  {cuenta && " Si la ARL guardada en su cuenta sigue vigente, deja estos campos vacíos."}
                </p>
                <CamposArl arl={arl} onCambio={(cambio) => setArl((a) => ({ ...a, ...cambio }))} />
              </fieldset>
            )
          )}

          <Problema>{error}</Problema>
          <div className="flex flex-wrap justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              disabled={ocupado}
              onClick={() => {
                setError(null);
                setRechazando((r) => !r);
              }}
            >
              {rechazando ? "Volver" : "Rechazar…"}
            </Button>
            <Button
              type="submit"
              disabled={ocupado}
              variant={rechazando ? "destructive" : "default"}
              className={rechazando ? undefined : cn(GRADIENTE, "text-panel-tinta hover:brightness-110")}
            >
              {ocupado ? "Guardando…" : rechazando ? "Rechazar solicitud" : "Aprobar e inscribir"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const TODOS = "todos";

function Compartir({ cursos, onCerrar }: { cursos: CursoEvento[]; onCerrar: () => void }) {
  const [curso, setCurso] = useState(TODOS);
  const enlace = enlaceInscripcion(
    window.location.origin + window.location.pathname,
    curso === TODOS ? null : Number(curso),
  );
  return (
    <Dialog open onOpenChange={(abierto) => !abierto && onCerrar()}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Compartir enlace de inscripción</DialogTitle>
          <DialogDescription>Quien lo abra puede enviar su solicitud sin tener cuenta.</DialogDescription>
        </DialogHeader>
        <Campo label="Curso">
          {(id) => (
            <Select value={curso} onValueChange={setCurso}>
              <SelectTrigger id={id}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={TODOS}>Todos los cursos abiertos</SelectItem>
                {cursos.filter((c) => admiteInscripcion(c)).map((c) => (
                  <SelectItem key={c.id} value={String(c.id)}>
                    {c.nombreCurso} · {formatDateShort(c.fechaInicio)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </Campo>
        <div
          role="img"
          aria-label="Código QR del enlace de inscripción"
          className="mx-auto w-52 rounded-lg bg-white p-2"
          dangerouslySetInnerHTML={{ __html: qrSvg(enlace) }}
        />
        <p className="text-sm text-white break-all select-all">{enlace}</p>
        <div className="flex justify-end">
          <Button variant="outline" onClick={() => copiar(enlace, "Enlace copiado")}>
            <Copy className="w-4 h-4" /> Copiar enlace
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

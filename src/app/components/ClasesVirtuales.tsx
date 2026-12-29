import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarDays, Clock, FileText, GraduationCap, Pencil, Plus, Trash2, Video } from "lucide-react";
import { toast } from "sonner@2.0.3";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog";
import { ClaseDialog } from "./ClaseDialog";
import { cn } from "./ui/utils";
import { inscripcionActiva, type CursoEvento, type Inscripcion } from "../models/curso";
import {
  MINUTOS_ANTES,
  admiteClases,
  estadoClase,
  plataforma,
  type ClaseVirtual,
  type ClaseVirtualRequest,
  type EstadoClase,
} from "../models/clase";
import { cursosService } from "../services/cursosService";
import { GRADIENTE } from "../lib/panel";
import { formatDateLong } from "../lib/dates";
import { can, type SessionUser } from "../lib/roles";

interface ClasesVirtualesProps {
  user: SessionUser;
  cursos: CursoEvento[];
  misInscripciones: Inscripcion[];
  onVerCursos: () => void;
}

const SECCIONES: { estado: EstadoClase; titulo: string }[] = [
  { estado: "DISPONIBLE", titulo: "Disponibles ahora" },
  { estado: "PROXIMA", titulo: "Próximas" },
  { estado: "FINALIZADA", titulo: "Anteriores" },
];

const ESTADO: Record<EstadoClase, { texto: string; color: string }> = {
  DISPONIBLE: { texto: "Disponible", color: "bg-green-400/20 text-green-200" },
  PROXIMA: { texto: "Próxima", color: "bg-blue-400/20 text-blue-200" },
  FINALIZADA: { texto: "Finalizada", color: "bg-white/10 text-white" },
};

const mensaje = (e: unknown) => (e instanceof Error ? e.message : "Ocurrió un error");

/** Clases virtuales: el participante entra a las de sus cursos; instructor y administrador las programan. */
export function ClasesVirtuales({ user, cursos, misInscripciones, onVerCursos }: ClasesVirtualesProps) {
  const gestiona = can.gestionarClases(user.role);
  const [clases, setClases] = useState<ClaseVirtual[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ahora, setAhora] = useState(() => new Date());
  const [editando, setEditando] = useState<ClaseVirtual | "nueva" | null>(null);
  const [porEliminar, setPorEliminar] = useState<ClaseVirtual | null>(null);

  // Solo se piden las clases de los cursos que le corresponden a cada rol.
  const misCursos = useMemo(() => {
    if (user.role === "administrador") return cursos;
    if (user.role === "instructor") return cursos.filter((c) => c.idInstructor === user.idInstructor);
    const inscritos = new Set(misInscripciones.filter(inscripcionActiva).map((i) => i.idCurso));
    return cursos.filter((c) => inscritos.has(c.id));
  }, [cursos, misInscripciones, user]);
  const cursosProgramables = misCursos.filter(admiteClases);

  const cargar = useCallback(async () => {
    try {
      const listas = await Promise.all(misCursos.map((c) => cursosService.clasesDeCurso(c.id)));
      setClases(listas.flat());
      setError(null);
    } catch (e) {
      setError(mensaje(e));
    }
  }, [misCursos]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  // El botón "Entrar a clase" se habilita solo, sin recargar la página.
  useEffect(() => {
    const reloj = setInterval(() => setAhora(new Date()), 15_000);
    return () => clearInterval(reloj);
  }, []);

  const guardar = async (datos: ClaseVirtualRequest) => {
    const idClase = editando && editando !== "nueva" ? editando.id : undefined;
    try {
      await cursosService.guardarClase(datos, idClase);
      toast.success(idClase ? "Clase actualizada" : "Clase programada", { description: datos.titulo });
      setEditando(null);
      setAhora(new Date());
      await cargar();
    } catch (e) {
      toast.error("No se guardó la clase", { description: mensaje(e) });
    }
  };

  const eliminar = async () => {
    if (!porEliminar) return;
    try {
      await cursosService.eliminarClase(porEliminar.id);
      toast.success("Clase eliminada", { description: porEliminar.titulo });
      await cargar();
    } catch (e) {
      toast.error("No se eliminó la clase", { description: mensaje(e) });
    }
    setPorEliminar(null);
  };

  return (
    <div className="p-4 sm:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-white">Clases virtuales</h1>
            <p className="mt-2 text-panel-texto">
              {gestiona
                ? "Programa las clases en línea y comparte el enlace y los materiales con los inscritos"
                : `Entra a las clases de tus cursos desde ${MINUTOS_ANTES} minutos antes de que empiecen`}
            </p>
          </div>
          {gestiona && (
            <Button
              className={cn(GRADIENTE, "text-panel-tinta hover:brightness-110")}
              disabled={cursosProgramables.length === 0}
              onClick={() => setEditando("nueva")}
            >
              <Plus className="w-4 h-4" /> Nueva clase
            </Button>
          )}
        </div>

        {error && (
          <p role="alert" className="text-red-200">
            {error}{" "}
            <button type="button" className="font-semibold underline" onClick={cargar}>
              Reintentar
            </button>
          </p>
        )}
        {!error && clases === null && <p className="text-panel-texto">Cargando clases…</p>}

        {clases?.length === 0 && (
          <div className="bg-panel-tarjeta rounded-xl border border-panel-linea p-8 text-center space-y-4">
            <Video className="w-10 h-10 mx-auto text-panel-menta" />
            <p className="text-panel-texto">
              {gestiona ? "Todavía no hay clases programadas." : "Tus cursos no tienen clases virtuales por ahora."}
            </p>
            {!gestiona && (
              <Button variant="outline" onClick={onVerCursos}>
                Ver cursos
              </Button>
            )}
          </div>
        )}

        {clases &&
          SECCIONES.map(({ estado, titulo }) => {
            const orden = estado === "FINALIZADA" ? -1 : 1;
            const lista = clases
              .filter((c) => estadoClase(c, ahora) === estado)
              .sort((a, b) => orden * a.inicio.localeCompare(b.inicio));
            if (lista.length === 0) return null;
            return (
              <section key={estado} aria-label={titulo}>
                <h2 className="text-xl font-semibold text-white mb-4">{titulo}</h2>
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {lista.map((c) => (
                    <TarjetaClase
                      key={c.id}
                      clase={c}
                      curso={cursos.find((x) => x.id === c.idCurso)}
                      estado={estado}
                      gestiona={gestiona}
                      onEditar={() => setEditando(c)}
                      onEliminar={() => setPorEliminar(c)}
                    />
                  ))}
                </div>
              </section>
            );
          })}
      </div>

      {editando && (
        <ClaseDialog
          clase={editando === "nueva" ? undefined : editando}
          cursos={cursosProgramables}
          onGuardar={guardar}
          onCerrar={() => setEditando(null)}
        />
      )}

      {porEliminar && (
        <Dialog open onOpenChange={(v) => !v && setPorEliminar(null)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>¿Eliminar esta clase?</DialogTitle>
              <DialogDescription>
                «{porEliminar.titulo}» dejará de aparecerles a los inscritos. No se puede deshacer.
              </DialogDescription>
            </DialogHeader>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setPorEliminar(null)}>
                Conservar
              </Button>
              <Button variant="outline" className="border-red-400/40 text-red-300 hover:bg-red-400/10" onClick={eliminar}>
                Eliminar clase
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

interface TarjetaClaseProps {
  clase: ClaseVirtual;
  curso?: CursoEvento;
  estado: EstadoClase;
  gestiona: boolean;
  onEditar: () => void;
  onEliminar: () => void;
}

function TarjetaClase({ clase, curso, estado, gestiona, onEditar, onEliminar }: TarjetaClaseProps) {
  // Quien dicta la clase puede abrir la sala antes; el participante espera a que esté disponible.
  const puedeEntrar = estado === "DISPONIBLE" || (gestiona && estado === "PROXIMA");
  return (
    <article
      className={cn(
        "bg-panel-tarjeta rounded-xl border p-5 flex flex-col gap-4 shadow-md",
        estado === "DISPONIBLE" ? "border-panel-menta" : "border-panel-linea",
      )}
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <Badge className={ESTADO[estado].color}>{ESTADO[estado].texto}</Badge>
          <span className="text-xs text-panel-texto">{plataforma(clase.enlace)}</span>
        </div>
        <h3 className="font-semibold text-white break-words">{clase.titulo}</h3>
        <p className="text-sm text-panel-texto">{curso?.nombreCurso}</p>
      </div>

      <ul className="space-y-1.5 text-sm text-panel-texto">
        <li className="flex items-center gap-2">
          <CalendarDays className="w-4 h-4 shrink-0 text-panel-menta" /> {formatDateLong(clase.inicio)}
        </li>
        <li className="flex items-center gap-2">
          <Clock className="w-4 h-4 shrink-0 text-panel-menta" /> {clase.inicio.slice(11, 16)} - {clase.fin.slice(11, 16)}
        </li>
        {curso && (
          <li className="flex items-center gap-2">
            <GraduationCap className="w-4 h-4 shrink-0 text-panel-menta" /> {curso.nombreInstructor}
          </li>
        )}
      </ul>

      {clase.materiales.length > 0 && (
        <div className="text-sm">
          <h4 className="font-medium text-white mb-1">Materiales</h4>
          <ul className="space-y-1">
            {clase.materiales.map((m, i) => (
              <li key={i}>
                <a
                  href={m.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-panel-menta hover:text-white underline-offset-4 hover:underline"
                >
                  <FileText className="w-4 h-4 shrink-0" /> {m.nombre}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-auto flex flex-wrap items-center gap-2">
        {puedeEntrar && (
          <Button asChild className={cn(GRADIENTE, "text-panel-tinta hover:brightness-110")}>
            <a href={clase.enlace} target="_blank" rel="noopener noreferrer">
              <Video className="w-4 h-4" /> Entrar a clase
            </a>
          </Button>
        )}
        {!puedeEntrar && estado === "PROXIMA" && (
          <p className="text-sm text-panel-texto">Podrás entrar {MINUTOS_ANTES} minutos antes del inicio.</p>
        )}
        {gestiona && (
          <div className="ml-auto flex gap-2">
            {estado !== "FINALIZADA" && (
              <Button variant="outline" size="icon" aria-label={`Editar ${clase.titulo}`} onClick={onEditar}>
                <Pencil className="w-4 h-4" />
              </Button>
            )}
            <Button variant="outline" size="icon" aria-label={`Eliminar ${clase.titulo}`} onClick={onEliminar}>
              <Trash2 className="w-4 h-4 text-red-300" />
            </Button>
          </div>
        )}
      </div>
    </article>
  );
}

import { useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { cn } from "./ui/utils";
import { EventPreviewDialog } from "./EventPreviewDialog";
import { NewEventDialog } from "./NewEventDialog";
import {
  ESTADO_CURSO_COLOR,
  ESTADO_CURSO_LABEL,
  horario,
  type CursoEvento,
  type CursoEventoRequest,
  type Inscripcion,
} from "../models/curso";
import { GRADIENTE, cursosDelDia, diaAlCambiarMes, semanasDelMes } from "../lib/panel";
import { formatDateLong, parseISODate, todayISO } from "../lib/dates";
import type { DisenoDiploma } from "../models/diploma";
import { can, type UserRole } from "../lib/roles";

interface CalendarioProps {
  role: UserRole;
  cursos: CursoEvento[];
  /** Inscripciones activas del participante. */
  inscripciones: Inscripcion[];
  onCrearCurso: (datos: CursoEventoRequest) => Promise<boolean>;
  onInscribirse: (idCurso: number) => Promise<void>;
  onCancelarInscripcion: (idInscripcion: number) => Promise<void>;
  onCambiarDiseno: (idCurso: number, diseno: DisenoDiploma) => Promise<void>;
}

/** Calendario del inicio: muestra los eventos del día elegido y permite programar en ese día. */
export function Calendario({
  role,
  cursos,
  inscripciones,
  onCrearCurso,
  onInscribirse,
  onCancelarInscripcion,
  onCambiarDiseno,
}: CalendarioProps) {
  const hoy = todayISO();
  const [dia, setDia] = useState(hoy);
  const [programando, setProgramando] = useState(false);
  const [idAbierto, setIdAbierto] = useState<number | null>(null);

  // El mes visible es siempre el del día elegido, para que la lista corresponda a lo que se ve.
  const elegido = parseISODate(dia)!;
  const mes = new Date(elegido.getFullYear(), elegido.getMonth(), 1);
  const mover = (n: number) => setDia(diaAlCambiarMes(dia, n, hoy));

  const delDia = cursosDelDia(cursos, dia).sort((a, b) => a.fechaInicio.slice(11).localeCompare(b.fechaInicio.slice(11)));
  const abierto = cursos.find((c) => c.id === idAbierto);
  const puedeProgramar = can.gestionarEventos(role);

  const crear = async (datos: CursoEventoRequest) => {
    const ok = await onCrearCurso(datos);
    if (ok) setDia(datos.fechaInicio.slice(0, 10));
    return ok;
  };

  return (
    <>
      <div className="flex items-center justify-center gap-4 mb-4">
        <button type="button" aria-label="Mes anterior" onClick={() => mover(-1)} className="p-1 hover:text-panel-menta">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <p className="w-40 text-center font-semibold first-letter:uppercase" aria-live="polite">
          {mes.toLocaleDateString("es-CO", { month: "long", year: "numeric" })}
        </p>
        <button type="button" aria-label="Mes siguiente" onClick={() => mover(1)} className="p-1 hover:text-panel-menta">
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
      <table className="w-full table-fixed text-center text-sm">
        <thead>
          <tr className="text-panel-texto">
            {["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"].map((d) => (
              <th key={d} scope="col" abbr={d} className="py-1 font-normal">
                {d[0]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {semanasDelMes(mes.getFullYear(), mes.getMonth()).map((semana, i) => (
            <tr key={i}>
              {semana.map((d, j) => {
                if (!d) return <td key={j} />;
                const cantidad = cursosDelDia(cursos, d).length;
                return (
                  <td key={j} className="p-0.5">
                    <button
                      type="button"
                      onClick={() => setDia(d)}
                      aria-pressed={d === dia}
                      aria-current={d === hoy ? "date" : undefined}
                      aria-label={`${formatDateLong(d)}${cantidad ? `, ${cantidad} evento${cantidad > 1 ? "s" : ""}` : ""}`}
                      className={cn(
                        "relative w-8 h-8 rounded-full hover:bg-white/15",
                        d === hoy && "ring-1 ring-panel-menta",
                        d === dia && cn(GRADIENTE, "text-panel-tinta font-semibold"),
                      )}
                    >
                      {Number(d.slice(8))}
                      {cantidad > 0 && (
                        <span
                          className={cn(
                            "absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full",
                            d === dia ? "bg-panel-tinta" : "bg-panel-menta",
                          )}
                        />
                      )}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-4 pt-4 border-t border-panel-linea text-sm flex-1 flex flex-col">
        <div aria-live="polite">
          <h3 className="font-semibold">{formatDateLong(dia)}</h3>
          <p className="text-panel-texto mb-3">
            {delDia.length === 0
              ? "Sin eventos este día"
              : `${delDia.length} evento${delDia.length > 1 ? "s" : ""}`}
          </p>
          <ul className="space-y-2 max-h-72 overflow-y-auto">
            {delDia.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => setIdAbierto(c.id)}
                  className="w-full p-3 text-left bg-white/5 border-l-2 border-panel-menta hover:bg-white/10"
                >
                  <span className="block font-medium">{c.nombreCurso}</span>
                  <span className="block text-panel-texto">
                    {horario(c)} · {c.lugar}
                  </span>
                  <span className="block text-panel-texto">{c.nombreInstructor}</span>
                  <span className="flex flex-wrap gap-2 mt-1.5 text-xs">
                    <span className={cn("px-2 py-0.5 rounded", ESTADO_CURSO_COLOR[c.estado])}>
                      {ESTADO_CURSO_LABEL[c.estado]}
                    </span>
                    {inscripciones.some((i) => i.idCurso === c.id) && (
                      <span className="px-2 py-0.5 rounded bg-panel-tinta text-panel-menta">Inscrito</span>
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        {puedeProgramar && (
          <div className="mt-auto pt-4 text-center">
            {dia > hoy ? (
              <button
                type="button"
                onClick={() => setProgramando(true)}
                className={cn(
                  "inline-flex items-center gap-2 px-6 py-2.5 font-medium uppercase text-panel-tinta hover:brightness-110",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
                  GRADIENTE,
                )}
              >
                <Plus className="w-4 h-4" />
                Programar evento
              </button>
            ) : (
              <p className="text-panel-texto">Para programar un evento, elige un día posterior a hoy.</p>
            )}
          </div>
        )}
      </div>

      {programando && <NewEventDialog open onOpenChange={setProgramando} onCrear={crear} fechaInicial={dia} />}
      {abierto && (
        <EventPreviewDialog
          open
          curso={abierto}
          role={role}
          inscripcion={inscripciones.find((i) => i.idCurso === abierto.id)}
          onInscribirse={onInscribirse}
          onCancelarInscripcion={onCancelarInscripcion}
          onCambiarDiseno={onCambiarDiseno}
          onOpenChange={(open) => !open && setIdAbierto(null)}
        />
      )}
    </>
  );
}

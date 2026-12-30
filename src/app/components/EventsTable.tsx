import { useState } from "react";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Eye, CheckCircle2, UserPlus, QrCode } from "lucide-react";
import { MiQRDialog } from "./MiQRDialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table";
import { EventPreviewDialog } from "./EventPreviewDialog";
import {
  ESTADO_CURSO_COLOR,
  ESTADO_CURSO_LABEL,
  admiteInscripcion,
  inscripcionActiva,
  type CursoEvento,
  type Inscripcion,
} from "../models/curso";
import { formatDateShort } from "../lib/dates";
import type { DisenoDiploma } from "../models/diploma";
import { can, type UserRole } from "../lib/roles";

interface EventsTableProps {
  cursos: CursoEvento[];
  role: UserRole;
  misInscripciones: Inscripcion[];
  onInscribirse: (idCurso: number) => Promise<void>;
  onCancelarInscripcion: (idInscripcion: number) => Promise<void>;
  onCambiarDiseno: (idCurso: number, diseno: DisenoDiploma) => Promise<void>;
}

export function EventsTable({ cursos, role, misInscripciones, onInscribirse, onCancelarInscripcion, onCambiarDiseno }: EventsTableProps) {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [enviando, setEnviando] = useState<number | null>(null);
  const [qrDe, setQrDe] = useState<Inscripcion | null>(null);
  const selected = cursos.find((c) => c.id === selectedId) ?? null;
  const puedeInscribirse = can.inscribirse(role);

  const inscripcionDe = (idCurso: number) =>
    misInscripciones.find((i) => i.idCurso === idCurso && inscripcionActiva(i));

  const inscribir = async (idCurso: number) => {
    setEnviando(idCurso);
    try {
      await onInscribirse(idCurso);
    } finally {
      setEnviando(null);
    }
  };

  const AccionInscripcion = ({ curso }: { curso: CursoEvento }) => {
    if (!puedeInscribirse) return null;
    const mia = inscripcionDe(curso.id);
    if (mia) {
      return (
        <span className="inline-flex items-center gap-2">
          <span className="inline-flex items-center gap-1 text-sm font-medium text-green-200">
            <CheckCircle2 className="w-4 h-4" /> Inscrito
          </span>
          {curso.estado !== "FINALIZADO" && curso.estado !== "CANCELADO" && (
            <Button size="sm" variant="outline" onClick={() => setQrDe(mia)}>
              <QrCode className="w-4 h-4" /> Mi QR
            </Button>
          )}
        </span>
      );
    }
    if (!admiteInscripcion(curso)) {
      return (
        <span className="text-sm text-panel-texto">
          {curso.estado === "PROGRAMADO" && curso.aforoDisponible === 0 ? "Sin cupos" : "Cerrado"}
        </span>
      );
    }
    return (
      <Button
        size="sm"
        className="bg-gradient-to-r from-panel-menta to-panel-cian text-panel-tinta hover:brightness-110"
        disabled={enviando === curso.id}
        onClick={() => inscribir(curso.id)}
      >
        <UserPlus className="w-4 h-4" /> {enviando === curso.id ? "Inscribiendo…" : "Inscribirme"}
      </Button>
    );
  };

  if (cursos.length === 0) {
    return <p className="text-center py-10 text-panel-texto">No se encontraron cursos con esos criterios.</p>;
  }

  return (
    <>
      {/* Escritorio: tabla */}
      <div className="hidden md:block">
        <Table>
          <TableHeader>
            <TableRow className="bg-white/5">
              <TableHead>Curso</TableHead>
              <TableHead className="w-32">Inicio</TableHead>
              <TableHead className="w-28">Cupos</TableHead>
              <TableHead className="w-32">Estado</TableHead>
              <TableHead className="w-56">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {cursos.map((curso) => (
              <TableRow key={curso.id} className="hover:bg-white/5">
                <TableCell>
                  <p className="font-medium text-white">{curso.nombreCurso}</p>
                  <p className="text-xs text-panel-texto">{curso.nombreInstructor}</p>
                </TableCell>
                <TableCell>{formatDateShort(curso.fechaInicio)}</TableCell>
                <TableCell>
                  {curso.inscritos}/{curso.cupoMaximo}
                </TableCell>
                <TableCell>
                  <Badge variant="secondary" className={ESTADO_CURSO_COLOR[curso.estado]}>
                    {ESTADO_CURSO_LABEL[curso.estado]}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setSelectedId(curso.id)}
                      className="text-panel-menta hover:text-white hover:bg-panel-menta/15"
                    >
                      <Eye className="w-4 h-4 mr-1" />
                      Ver
                    </Button>
                    <AccionInscripcion curso={curso} />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Móvil: tarjetas, para no forzar scroll horizontal */}
      <ul className="md:hidden divide-y divide-panel-linea">
        {cursos.map((curso) => (
          <li key={curso.id} className="p-4 space-y-2">
            <div className="flex items-start justify-between gap-3">
              <p className="font-medium text-white">{curso.nombreCurso}</p>
              <Badge variant="secondary" className={ESTADO_CURSO_COLOR[curso.estado]}>
                {ESTADO_CURSO_LABEL[curso.estado]}
              </Badge>
            </div>
            <p className="text-sm text-panel-texto">
              Inicia {formatDateShort(curso.fechaInicio)} · Cupos {curso.inscritos}/{curso.cupoMaximo}
            </p>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={() => setSelectedId(curso.id)}>
                <Eye className="w-4 h-4" /> Ver detalle
              </Button>
              <AccionInscripcion curso={curso} />
            </div>
          </li>
        ))}
      </ul>

      {qrDe && <MiQRDialog inscripcion={qrDe} open onOpenChange={(o) => !o && setQrDe(null)} />}

      {selected && (
        <EventPreviewDialog
          curso={selected}
          role={role}
          inscripcion={inscripcionDe(selected.id)}
          cancelada={misInscripciones.find((i) => i.idCurso === selected.id && !inscripcionActiva(i))}
          onInscribirse={inscribir}
          onCancelarInscripcion={onCancelarInscripcion}
          onCambiarDiseno={onCambiarDiseno}
          open={selectedId !== null}
          onOpenChange={(open) => !open && setSelectedId(null)}
        />
      )}
    </>
  );
}

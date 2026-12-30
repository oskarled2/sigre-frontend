import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Award, Calendar, MapPin, Users, Clock, GraduationCap, CheckCircle2, ClipboardList, UserPlus, XCircle } from "lucide-react";
import {
  ESTADO_CURSO_COLOR,
  ESTADO_CURSO_LABEL,
  ESTADO_INSCRIPCION_LABEL,
  MODALIDAD_COLOR,
  MODALIDAD_LABEL,
  admiteInscripcion,
  horario,
  inscripcionActiva,
  type CursoEvento,
  type Inscripcion,
} from "../models/curso";
import { cursosService } from "../services/cursosService";
import { AsistenciaManual } from "./AsistenciaManual";
import { DiplomaDialog } from "./DiplomaDialog";
import { FichaDialog } from "./FichaDialog";
import { SelectorDiseno } from "./SelectorDiseno";
import { INSTITUCION_SIN_DATOS_LEGALES, programaDeCurso, type DatosDiploma, type DisenoDiploma } from "../models/diploma";
import { formatDateLong, formatDateShort, todayISO } from "../lib/dates";
import { can, type UserRole } from "../lib/roles";

interface EventPreviewDialogProps {
  curso: CursoEvento;
  role: UserRole;
  /** Inscripción activa del participante en este curso, si existe. */
  inscripcion?: Inscripcion;
  /** Inscripción cancelada, para consultar la ficha o retirar los datos de salud. */
  cancelada?: Inscripcion;
  onInscribirse: (idCurso: number) => Promise<void>;
  onCancelarInscripcion: (idInscripcion: number) => Promise<void>;
  onCambiarDiseno: (idCurso: number, diseno: DisenoDiploma) => Promise<void>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function Fila({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between items-center gap-4">
      <span className="text-sm text-panel-texto">{label}</span>
      <span className="text-sm font-medium text-white text-right">{children}</span>
    </div>
  );
}

function Bloque({ icon: Icon, color, title, children }: { icon: typeof Calendar; color: string; title: string; children: React.ReactNode }) {
  return (
    <div className="bg-panel-tarjeta border border-panel-linea rounded-lg p-5">
      <div className="flex items-center gap-2 mb-4">
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${color}`}>
          <Icon className="w-4 h-4" />
        </div>
        <h3 className="font-semibold text-white">{title}</h3>
      </div>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

export function EventPreviewDialog({
  curso,
  role,
  inscripcion,
  cancelada,
  onInscribirse,
  onCancelarInscripcion,
  onCambiarDiseno,
  open,
  onOpenChange,
}: EventPreviewDialogProps) {
  const esPersonal = role !== "participante";
  const [asistentes, setAsistentes] = useState<Inscripcion[] | null>(null);
  const [errorAsistentes, setErrorAsistentes] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [fichaDe, setFichaDe] = useState<Inscripcion | null>(null);
  const [diploma, setDiploma] = useState<number | DatosDiploma | null>(null);
  const diseno = curso.disenoDiploma ?? "ECM";
  const conFicha = inscripcion ?? cancelada;
  const enCurso =
    curso.estado === "EN_CURSO" || (curso.estado === "PROGRAMADO" && curso.fechaInicio.slice(0, 10) <= todayISO());

  // El instructor y el administrador ven quiénes están inscritos (GET /api/cursos/{id}/inscripciones).
  useEffect(() => {
    if (!open || !esPersonal) return;
    // Si se abre otro curso antes de recibir la respuesta, se descarta para no mezclar inscritos
    let vigente = true;
    setAsistentes(null);
    setErrorAsistentes(null);
    cursosService
      .inscripcionesDeCurso(curso.id)
      .then((l) => vigente && setAsistentes(l))
      .catch((e) => vigente && setErrorAsistentes(e instanceof Error ? e.message : "Error al cargar inscritos"));
    return () => {
      vigente = false;
    };
  }, [open, esPersonal, curso.id, curso.inscritos]);

  const accion = async (fn: () => Promise<void>) => {
    setEnviando(true);
    try {
      await fn();
    } finally {
      setEnviando(false);
    }
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", minimumFractionDigits: 0 }).format(amount);

  const verMuestra = () =>
    setDiploma({
      diseno,
      numero: "",
      nombreParticipante: "Nombre del participante",
      nombreCurso: curso.nombreCurso,
      ...programaDeCurso(curso.nombreCurso),
      duracionHoras: curso.duracionHoras,
      fechaInicio: curso.fechaInicio.slice(0, 10),
      fechaFin: curso.fechaFin.slice(0, 10),
      fechaExpedicion: curso.fechaFin.slice(0, 10),
      entrenador: curso.nombreInstructor,
      institucion: INSTITUCION_SIN_DATOS_LEGALES,
    });

  // El diploma se abre en su propia ventana; al cerrarla se vuelve al detalle del curso
  if (open && diploma !== null) return <DiplomaDialog diploma={diploma} onCerrar={() => setDiploma(null)} />;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-panel-cian to-panel-menta rounded-lg flex items-center justify-center">
              <GraduationCap className="w-5 h-5 text-panel-tinta" />
            </div>
            Detalle del curso
          </DialogTitle>
          <DialogDescription>Información del curso y su disponibilidad de cupos</DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-1 sm:px-6 pb-6">
          <div className="bg-white/5 border border-panel-menta/50 rounded-lg p-6 mb-6">
            <div className="flex items-start justify-between gap-4 flex-wrap mb-2">
              <div>
                <h2 className="text-2xl font-bold text-white">{curso.nombreCurso}</h2>
                {curso.tipo && <p className="text-panel-texto">{curso.tipo}</p>}
              </div>
              <div className="flex gap-2">
                <Badge className={ESTADO_CURSO_COLOR[curso.estado]}>{ESTADO_CURSO_LABEL[curso.estado]}</Badge>
                {curso.modalidad && (
                  <Badge className={MODALIDAD_COLOR[curso.modalidad]}>{MODALIDAD_LABEL[curso.modalidad]}</Badge>
                )}
              </div>
            </div>
            {curso.descripcion && <p className="text-white text-sm leading-relaxed">{curso.descripcion}</p>}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <Bloque icon={Calendar} color="bg-blue-400/20 text-blue-300" title="Fechas y horario">
              <Fila label="Inicio:">{formatDateLong(curso.fechaInicio)}</Fila>
              <Fila label="Fin:">{formatDateLong(curso.fechaFin)}</Fila>
              <Fila label="Horario:">{horario(curso)}</Fila>
            </Bloque>

            <Bloque icon={Clock} color="bg-green-400/20 text-green-300" title="Duración y aforo">
              <Fila label="Duración:">{curso.duracionHoras} horas</Fila>
              <Fila label="Cupo máximo:">{curso.cupoMaximo} personas</Fila>
              <Fila label="Inscritos:">{curso.inscritos}</Fila>
              <Fila label="Cupos libres:">
                <span className={curso.aforoDisponible === 0 ? "text-red-300" : "text-green-200"}>
                  {curso.aforoDisponible}
                </span>
              </Fila>
            </Bloque>

            <Bloque icon={MapPin} color="bg-purple-400/20 text-purple-300" title="Ubicación">
              <Fila label="Lugar:">{curso.lugar}</Fila>
              {curso.ciudad && <Fila label="Ciudad:">{curso.ciudad}</Fila>}
            </Bloque>

            <Bloque icon={Users} color="bg-panel-menta/15 text-panel-menta" title="Instructor y costo">
              <Fila label="Instructor:">{curso.nombreInstructor}</Fila>
              {curso.costo !== undefined && <Fila label="Costo:">{formatCurrency(curso.costo)}</Fila>}
            </Bloque>
          </div>

          {/* Inscripción del participante */}
          {inscripcion && (
            <div className="bg-green-400/10 border border-green-400/40 rounded-lg p-4 mb-6 text-sm text-green-200">
              Estás inscrito desde el {formatDateShort(inscripcion.fechaInscripcion)}. Estado:{" "}
              <strong>{ESTADO_INSCRIPCION_LABEL[inscripcion.estado]}</strong>.
            </div>
          )}

          {can.gestionarEventos(role) && (
            <div className="bg-panel-tarjeta border border-panel-linea rounded-lg p-5 mb-6 space-y-3">
              <h3 className="font-semibold text-white">Diseño del diploma</h3>
              <p className="text-sm text-panel-texto">Se usa en todos los diplomas de este curso, también en los ya emitidos.</p>
              <div className="flex flex-wrap items-center gap-3">
                <SelectorDiseno
                  valor={diseno}
                  deshabilitado={enviando}
                  onCambiar={(d) => accion(() => onCambiarDiseno(curso.id, d))}
                />
                <Button variant="outline" onClick={verMuestra}>
                  <Award className="w-4 h-4" /> Ver muestra
                </Button>
              </div>
            </div>
          )}

          {/* Inscritos (solo personal de ECM) */}
          {esPersonal && (
            <div className="bg-panel-tarjeta border border-panel-linea rounded-lg p-5">
              <h3 className="font-semibold text-white mb-3">Inscritos</h3>
              {errorAsistentes && <p className="text-sm text-red-300">{errorAsistentes}</p>}
              {!errorAsistentes && asistentes === null && <p className="text-sm text-panel-texto">Cargando…</p>}
              {asistentes && asistentes.length === 0 && (
                <p className="text-sm text-panel-texto">Todavía no hay inscritos en este curso.</p>
              )}
              {asistentes && asistentes.length > 0 && (
                <ul className="divide-y divide-panel-linea">
                  {asistentes.map((a) => (
                    <li key={a.id} className="py-2 flex items-center justify-between gap-4 flex-wrap text-sm">
                      <span>
                        <span className="font-medium text-white">{a.nombreUsuario}</span>{" "}
                        <span className="text-panel-texto">· {a.correoUsuario}</span>
                      </span>
                      <span className="flex flex-wrap items-center justify-end gap-3 text-white">
                        {ESTADO_INSCRIPCION_LABEL[a.estado]}
                        {a.asistencia && <span className="text-green-200">Asistió</span>}
                        {can.registrarAsistenciaManual(role) && enCurso && inscripcionActiva(a) && !a.asistencia && (
                          <AsistenciaManual
                            inscripcion={a}
                            onRegistrada={(r) => setAsistentes((l) => l && l.map((x) => (x.id === r.id ? r : x)))}
                          />
                        )}
                        {a.certificado && (
                          <Button
                            size="sm"
                            variant="outline"
                            aria-label={`Ver el diploma de ${a.nombreUsuario}`}
                            onClick={() => setDiploma(a.id)}
                          >
                            <Award className="w-4 h-4" /> Diploma
                          </Button>
                        )}
                        {can.verFichas(role) && (
                          <Button
                            size="sm"
                            variant="outline"
                            aria-label={`Ver la ficha de ${a.nombreUsuario}`}
                            onClick={() => setFichaDe(a)}
                          >
                            <ClipboardList className="w-4 h-4" /> Ficha
                          </Button>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 px-6 py-4 border-t bg-white/5 flex-wrap">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cerrar
          </Button>
          {can.inscribirse(role) && conFicha && (
            <Button variant="outline" onClick={() => setFichaDe(conFicha)}>
              <ClipboardList className="w-4 h-4" /> Mi ficha
            </Button>
          )}
          {can.inscribirse(role) &&
            (inscripcion ? (
              <>
                <span className="inline-flex items-center gap-1 px-3 text-sm font-medium text-green-200">
                  <CheckCircle2 className="w-4 h-4" /> Ya estás inscrito
                </span>
                <Button
                  variant="outline"
                  className="border-red-400/40 text-red-300 hover:bg-red-400/10"
                  disabled={enviando}
                  onClick={() => accion(() => onCancelarInscripcion(inscripcion.id))}
                >
                  <XCircle className="w-4 h-4" /> Cancelar inscripción
                </Button>
              </>
            ) : (
              <Button
                className="bg-gradient-to-r from-panel-menta to-panel-cian text-panel-tinta hover:brightness-110"
                disabled={!admiteInscripcion(curso) || enviando}
                onClick={() => accion(() => onInscribirse(curso.id))}
              >
                <UserPlus className="w-4 h-4" />
                {admiteInscripcion(curso) ? "Inscribirme" : "Inscripción cerrada"}
              </Button>
            ))}
        </div>

        {fichaDe && <FichaDialog inscripcion={fichaDe} role={role} onCerrar={() => setFichaDe(null)} />}
      </DialogContent>
    </Dialog>
  );
}

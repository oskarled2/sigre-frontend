import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Search, Users, UserCheck, Award, ScanLine, Camera } from "lucide-react";
import { toast } from "sonner@2.0.3";
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table";
import { StatCard } from "./StatCard";
import { ESTADO_INSCRIPCION_LABEL, inscripcionActiva, type CursoEvento, type Inscripcion } from "../models/curso";
import { NOTA_MAXIMA, NOTA_MINIMA_APROBACION } from "../models/reglas";
import { cursosService } from "../services/cursosService";
import { formatDateShort } from "../lib/dates";
import type { SessionUser } from "../lib/roles";

interface MisParticipantesProps {
  user: SessionUser;
  cursos: CursoEvento[];
}

const mensaje = (e: unknown) => (e instanceof Error ? e.message : "Ocurrió un error");

/**
 * Vista del instructor: inscritos en sus cursos, registro de asistencia con el código QR (RF-03)
 * y registro de notas teórica y práctica. Al aprobar, el sistema emite el certificado.
 */
export function MisParticipantes({ user, cursos }: MisParticipantesProps) {
  const [inscripciones, setInscripciones] = useState<Inscripcion[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState("");
  const [codigo, setCodigo] = useState("");

  const misCursos = useMemo(() => cursos.filter((c) => c.idInstructor === user.idInstructor), [cursos, user]);
  const estadoCurso = useMemo(() => new Map(cursos.map((c) => [c.id, c.estado])), [cursos]);

  const cargar = useCallback(async () => {
    try {
      const listas = await Promise.all(misCursos.map((c) => cursosService.inscripcionesDeCurso(c.id)));
      setInscripciones(listas.flat().filter(inscripcionActiva));
      setError(null);
    } catch (e) {
      setError(mensaje(e));
    }
  }, [misCursos]);

  useEffect(() => {
    setInscripciones(null);
    cargar();
  }, [cargar]);

  const registrarAsistencia = useCallback(
    async (texto: string) => {
      if (!texto.trim()) return;
      try {
        const ins = await cursosService.registrarAsistenciaQR(texto);
        toast.success("Asistencia registrada", { description: `${ins.nombreUsuario} · ${ins.nombreCurso}` });
        setCodigo("");
        await cargar();
      } catch (e) {
        toast.error("No se registró la asistencia", { description: mensaje(e) });
      }
    },
    [cargar],
  );

  const onEscanear = (e: FormEvent) => {
    e.preventDefault();
    registrarAsistencia(codigo);
  };

  const filtradas = (inscripciones ?? []).filter((i) => {
    const q = busqueda.trim().toLowerCase();
    return !q || i.nombreUsuario.toLowerCase().includes(q) || i.nombreCurso.toLowerCase().includes(q);
  });

  const lista = inscripciones ?? [];
  const stats = [
    { label: "Inscritos", value: lista.length, icon: Users, color: "orange" as const },
    { label: "Con asistencia", value: lista.filter((i) => i.asistencia).length, icon: UserCheck, color: "blue" as const },
    { label: "Certificados emitidos", value: lista.filter((i) => i.certificado).length, icon: Award, color: "green" as const },
  ];

  return (
    <div className="p-4 sm:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-white">Mis participantes</h1>
          <p className="mt-2 text-panel-texto">
            Asistencia y notas de los {misCursos.length} cursos que tienes asignados
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {stats.map((s) => (
            <StatCard key={s.label} {...s} />
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <form
            onSubmit={onEscanear}
            className="bg-panel-tarjeta rounded-xl p-4 sm:p-6 shadow-md border border-panel-linea space-y-3"
          >
            <label htmlFor="codigo-qr" className="flex items-center gap-2 font-semibold text-white">
              <ScanLine className="w-5 h-5 text-panel-menta" /> Registrar asistencia con QR
            </label>
            <p className="text-sm text-panel-texto">
              Enfoca el campo y lee el código con el lector (funciona como teclado), o escríbelo y pulsa Enter.
            </p>
            <div className="flex gap-2">
              <Input
                id="codigo-qr"
                value={codigo}
                onChange={(e) => setCodigo(e.target.value)}
                placeholder="SIGRE-INS-…"
                autoComplete="off"
                className="font-mono"
              />
              <Button type="submit" className="bg-gradient-to-r from-panel-menta to-panel-cian text-panel-tinta hover:brightness-110">
                Registrar
              </Button>
            </div>
            <LectorCamara onLeido={registrarAsistencia} />
          </form>

          <div className="bg-panel-tarjeta rounded-xl p-4 sm:p-6 shadow-md border border-panel-linea space-y-3">
            <label htmlFor="buscar-inscritos" className="font-semibold text-white block">
              Buscar inscritos
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-panel-texto" />
              <Input
                id="buscar-inscritos"
                type="search"
                placeholder="Participante o curso…"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                className="pl-10"
              />
            </div>
            <p className="text-sm text-panel-texto">
              Nota definitiva = (teórica + práctica) / 2. Aprueba con {NOTA_MINIMA_APROBACION.toFixed(1)} o más sobre{" "}
              {NOTA_MAXIMA}.
            </p>
          </div>
        </div>

        <div className="bg-panel-tarjeta rounded-xl shadow-md border border-panel-linea overflow-x-auto">
          {error && <p className="p-6 text-red-300">{error}</p>}
          {!error && inscripciones === null && <p className="p-6 text-panel-texto">Cargando inscritos…</p>}
          {inscripciones && filtradas.length === 0 && (
            <p className="p-6 text-panel-texto">No hay participantes inscritos en tus cursos.</p>
          )}
          {filtradas.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow className="bg-white/5">
                  <TableHead>Participante</TableHead>
                  <TableHead>Curso</TableHead>
                  <TableHead>Asistencia</TableHead>
                  <TableHead className="min-w-72">Evaluación</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtradas.map((i) => (
                  <TableRow key={i.id}>
                    <TableCell>
                      <p className="font-medium text-white">{i.nombreUsuario}</p>
                      <p className="text-xs text-panel-texto">{ESTADO_INSCRIPCION_LABEL[i.estado]}</p>
                    </TableCell>
                    <TableCell>{i.nombreCurso}</TableCell>
                    <TableCell>
                      {i.asistencia ? (
                        <Badge className="bg-green-400/20 text-green-200">{formatDateShort(i.asistencia)}</Badge>
                      ) : (
                        <span className="text-sm text-panel-texto">
                          {estadoCurso.get(i.idCurso) === "EN_CURSO" ? "Pendiente" : "—"}
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Evaluacion inscripcion={i} onCalificado={cargar} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      </div>
    </div>
  );
}

function Evaluacion({ inscripcion: i, onCalificado }: { inscripcion: Inscripcion; onCalificado: () => void }) {
  const [teorica, setTeorica] = useState("");
  const [practica, setPractica] = useState("");
  const [enviando, setEnviando] = useState(false);

  if (i.notaDefinitiva != null) {
    const aprobado = i.estado === "APROBADO";
    return (
      <div className="text-sm">
        <p>
          {i.notaTeorica?.toFixed(1)} / {i.notaPractica?.toFixed(1)} →{" "}
          <strong className={aprobado ? "text-green-200" : "text-red-300"}>{i.notaDefinitiva.toFixed(2)}</strong>{" "}
          {aprobado ? "Aprobado" : "No aprobado"}
        </p>
        {i.certificado && <p className="font-mono text-xs text-panel-texto">{i.certificado.numero}</p>}
      </div>
    );
  }
  if (!i.asistencia) return <span className="text-sm text-panel-texto">Requiere asistencia</span>;

  const calificar = async (e: FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    try {
      const r = await cursosService.calificar(i.id, Number(teorica), Number(practica));
      if (r.certificado) {
        toast.success("Aprobado: certificado emitido", { description: r.certificado.numero });
      } else {
        toast.info("Calificación registrada", {
          description: `Nota definitiva ${r.notaDefinitiva?.toFixed(2)}: no aprobado`,
        });
      }
      onCalificado();
    } catch (err) {
      toast.error("No se registró la nota", { description: mensaje(err) });
    } finally {
      setEnviando(false);
    }
  };

  const campo = "w-24 h-8";
  return (
    <form onSubmit={calificar} className="flex flex-wrap items-center gap-2">
      <Input
        aria-label={`Nota teórica de ${i.nombreUsuario}`}
        type="number"
        step="0.1"
        min={0}
        max={NOTA_MAXIMA}
        required
        placeholder="Teórica"
        value={teorica}
        onChange={(e) => setTeorica(e.target.value)}
        className={campo}
      />
      <Input
        aria-label={`Nota práctica de ${i.nombreUsuario}`}
        type="number"
        step="0.1"
        min={0}
        max={NOTA_MAXIMA}
        required
        placeholder="Práctica"
        value={practica}
        onChange={(e) => setPractica(e.target.value)}
        className={campo}
      />
      <Button size="sm" type="submit" disabled={enviando} className="bg-gradient-to-r from-panel-menta to-panel-cian text-panel-tinta hover:brightness-110">
        Calificar
      </Button>
    </form>
  );
}

// BarcodeDetector existe en Chrome y Edge. Donde no existe, el botón no aparece y se usa el lector o el teclado.
type Detector = { detect: (v: HTMLVideoElement) => Promise<{ rawValue: string }[]> };
const BarcodeDetectorCtor = (globalThis as unknown as { BarcodeDetector?: new (o: object) => Detector })
  .BarcodeDetector;

function LectorCamara({ onLeido }: { onLeido: (texto: string) => void }) {
  const [activo, setActivo] = useState(false);
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!activo || !video || !BarcodeDetectorCtor) return;
    let detenido = false;
    let stream: MediaStream | null = null;
    const detector = new BarcodeDetectorCtor({ formats: ["qr_code"] });
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        if (detenido) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        video.srcObject = stream;
        await video.play();
        while (!detenido) {
          const [leido] = await detector.detect(video);
          if (leido) {
            onLeido(leido.rawValue);
            setActivo(false);
            break;
          }
          await new Promise((r) => setTimeout(r, 300));
        }
      } catch (e) {
        if (!detenido) {
          toast.error("No se pudo usar la cámara", { description: mensaje(e) });
          setActivo(false);
        }
      }
    })();
    return () => {
      detenido = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [activo, video, onLeido]);

  if (!BarcodeDetectorCtor) return null;
  return (
    <div className="space-y-2">
      <Button type="button" variant="outline" size="sm" onClick={() => setActivo((a) => !a)}>
        <Camera className="w-4 h-4" /> {activo ? "Detener cámara" : "Leer con la cámara"}
      </Button>
      {activo && <video ref={setVideo} muted playsInline className="w-full max-w-xs rounded-lg border" />}
    </div>
  );
}

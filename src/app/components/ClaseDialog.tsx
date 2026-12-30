import { useState, type FormEvent } from "react";
import { Plus, Trash2, Video } from "lucide-react";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import type { CursoEvento } from "../models/curso";
import {
  MINUTOS_MEET_GRATIS,
  NUEVA_REUNION_MEET,
  errorClase,
  normalizarEnlace,
  plataforma,
  superaMeetGratis,
  type ClaseVirtual,
  type ClaseVirtualRequest,
  type MaterialClase,
} from "../models/clase";
import { GRADIENTE } from "../lib/panel";
import { formatDateShort, todayISO } from "../lib/dates";
import { cn } from "./ui/utils";

interface ClaseDialogProps {
  /** Clase que se edita; sin ella, el formulario crea una nueva. */
  clase?: ClaseVirtual;
  /** Cursos en los que el usuario puede programar clases. */
  cursos: CursoEvento[];
  onGuardar: (datos: ClaseVirtualRequest) => Promise<void>;
  onCerrar: () => void;
}

export function ClaseDialog({ clase, cursos, onGuardar, onCerrar }: ClaseDialogProps) {
  const [idCurso, setIdCurso] = useState(clase ? String(clase.idCurso) : cursos.length === 1 ? String(cursos[0].id) : "");
  const [titulo, setTitulo] = useState(clase?.titulo ?? "");
  const [fecha, setFecha] = useState(clase?.inicio.slice(0, 10) ?? "");
  const [horaInicio, setHoraInicio] = useState(clase?.inicio.slice(11, 16) ?? "18:00");
  const [horaFin, setHoraFin] = useState(clase?.fin.slice(11, 16) ?? "20:00");
  const [enlace, setEnlace] = useState(clase?.enlace ?? "");
  const [materiales, setMateriales] = useState<MaterialClase[]>(clase?.materiales ?? []);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const curso = cursos.find((c) => String(c.id) === idCurso);
  const desde = curso?.fechaInicio.slice(0, 10) ?? "";
  const hasta = curso?.fechaFin.slice(0, 10);

  const avisoMeet =
    plataforma(normalizarEnlace(enlace)) === "Google Meet" &&
    superaMeetGratis(`2000-01-01T${horaInicio}`, `2000-01-01T${horaFin}`);

  const cambiarMaterial = (i: number, cambio: Partial<MaterialClase>) =>
    setMateriales((prev) => prev.map((m, j) => (j === i ? { ...m, ...cambio } : m)));

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (!curso) return setError("Selecciona el curso");
    if (!fecha || !horaInicio || !horaFin) return setError("Indica la fecha y las horas de la clase");
    // Al editar sin mover la fecha ni la hora de fin se respeta el fin original (puede pasar la medianoche).
    const conserva = clase && clase.inicio.slice(0, 10) === fecha && clase.fin.slice(11, 16) === horaFin;
    const datos: ClaseVirtualRequest = {
      idCurso: curso.id,
      titulo: titulo.trim(),
      inicio: `${fecha}T${horaInicio}:00`,
      fin: conserva ? clase.fin : `${fecha}T${horaFin}:00`,
      enlace: normalizarEnlace(enlace),
      materiales: materiales.map((m) => ({ nombre: m.nombre.trim(), url: normalizarEnlace(m.url) })),
    };
    const problema = errorClase(datos, curso);
    setError(problema);
    if (problema) return;
    setGuardando(true);
    await onGuardar(datos);
    setGuardando(false);
  };

  return (
    <Dialog open onOpenChange={(v) => !v && onCerrar()}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{clase ? "Editar clase virtual" : "Nueva clase virtual"}</DialogTitle>
          <DialogDescription>Los inscritos en el curso verán la clase, el enlace y los materiales.</DialogDescription>
        </DialogHeader>

        <form onSubmit={enviar} noValidate className="min-w-0 space-y-5">
          <div className="space-y-1.5">
            <Label htmlFor="clase-curso">Curso</Label>
            <Select value={idCurso} onValueChange={setIdCurso} disabled={!!clase}>
              <SelectTrigger id="clase-curso">
                <SelectValue placeholder="Selecciona el curso" />
              </SelectTrigger>
              <SelectContent>
                {cursos.map((c) => (
                  <SelectItem key={c.id} value={String(c.id)}>
                    {c.nombreCurso}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {curso && (
              <p className="text-xs text-panel-texto">
                El curso va del {formatDateShort(curso.fechaInicio)} al {formatDateShort(curso.fechaFin)}.
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="clase-titulo">Título de la clase</Label>
            <Input
              id="clase-titulo"
              maxLength={150}
              placeholder="Ej: Inspección de equipos"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5 col-span-2 sm:col-span-1">
              <Label htmlFor="clase-fecha">Fecha</Label>
              <Input
                id="clase-fecha"
                type="date"
                min={desde > todayISO() ? desde : todayISO()}
                max={hasta}
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="clase-inicio">Hora de inicio</Label>
              <Input id="clase-inicio" type="time" value={horaInicio} onChange={(e) => setHoraInicio(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="clase-fin">Hora de fin</Label>
              <Input id="clase-fin" type="time" value={horaFin} onChange={(e) => setHoraFin(e.target.value)} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="clase-enlace">Enlace de la clase</Label>
            <div className="flex flex-wrap sm:flex-nowrap gap-2">
              <Input
                id="clase-enlace"
                type="url"
                placeholder="https://meet.google.com/abc-defg-hij"
                aria-describedby="clase-enlace-ayuda"
                value={enlace}
                onChange={(e) => setEnlace(e.target.value)}
              />
              <Button asChild variant="outline" className="shrink-0">
                <a href={NUEVA_REUNION_MEET} target="_blank" rel="noopener noreferrer">
                  <Video className="w-4 h-4" /> Crear en Google Meet
                </a>
              </Button>
            </div>
            <p id="clase-enlace-ayuda" className="text-xs text-panel-texto">
              Crea la reunión con tu cuenta de Google, copia su enlace y pégalo aquí. También sirve Zoom, Teams o Moodle.
            </p>
            {avisoMeet && (
              <p role="status" className="text-xs text-amber-200">
                Google Meet gratis dura {MINUTOS_MEET_GRATIS} minutos con 3 o más personas. Si no tienes un plan de pago,
                programa la clase en dos partes.
              </p>
            )}
          </div>

          <fieldset className="space-y-3">
            <legend className="text-sm font-medium text-white">Materiales (opcional)</legend>
            {materiales.map((m, i) => (
              <div key={i} className="flex flex-wrap sm:flex-nowrap gap-2">
                <Input
                  aria-label={`Nombre del material ${i + 1}`}
                  placeholder="Nombre"
                  value={m.nombre}
                  onChange={(e) => cambiarMaterial(i, { nombre: e.target.value })}
                />
                <Input
                  aria-label={`Enlace del material ${i + 1}`}
                  type="url"
                  placeholder="https://…"
                  value={m.url}
                  onChange={(e) => cambiarMaterial(i, { url: e.target.value })}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="shrink-0"
                  aria-label={`Quitar material ${i + 1}`}
                  onClick={() => setMateriales((prev) => prev.filter((_, j) => j !== i))}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setMateriales((prev) => [...prev, { nombre: "", url: "" }])}
            >
              <Plus className="w-4 h-4" /> Agregar material
            </Button>
          </fieldset>

          {error && (
            <p role="alert" className="text-sm text-red-300">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button type="button" variant="outline" onClick={onCerrar}>
              Cancelar
            </Button>
            <Button type="submit" disabled={guardando} className={cn(GRADIENTE, "text-panel-tinta hover:brightness-110")}>
              {guardando ? "Guardando…" : clase ? "Guardar cambios" : "Programar clase"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

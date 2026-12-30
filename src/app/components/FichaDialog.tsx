import { useEffect, useId, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner@2.0.3";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Textarea } from "./ui/textarea";
import { cn } from "./ui/utils";
import { inscripcionActiva, type Inscripcion } from "../models/curso";
import {
  FICHA_VACIA,
  REGIMEN_LABEL,
  SALUD_VACIA,
  aFormulario,
  errorFicha,
  errorSalud,
  saludParaEnviar,
  type DatosFicha,
  type Ficha,
  type Regimen,
  type Salud,
  type SaludRequest,
  type TextoAutorizacion,
} from "../models/ficha";
import { fichaService } from "../services/fichaService";
import { formatDateLong, todayISO } from "../lib/dates";
import { GRADIENTE } from "../lib/panel";
import type { UserRole } from "../lib/roles";

const mensaje = (e: unknown) => (e instanceof Error ? e.message : "Ocurrió un error. Inténtalo de nuevo");

function Campo({ label, opcional, children }: { label: string; opcional?: boolean; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="space-y-1.5 min-w-0">
      <Label htmlFor={id}>
        {label}
        {opcional && <span className="font-normal text-panel-texto"> (opcional)</span>}
      </Label>
      {children(id)}
    </div>
  );
}

function SiNo({ pregunta, valor, onCambio }: { pregunta: string; valor: boolean | null; onCambio: (v: boolean) => void }) {
  const nombre = useId();
  return (
    <fieldset className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
      <legend className="sr-only">{pregunta}</legend>
      <span aria-hidden="true" className="text-sm text-white">
        {pregunta}
      </span>
      <span className="flex gap-5">
        {[true, false].map((opcion) => (
          <label key={String(opcion)} className="flex items-center gap-2 py-1 text-sm cursor-pointer">
            <input
              type="radio"
              name={nombre}
              className="w-4 h-4 accent-panel-menta"
              checked={valor === opcion}
              onChange={() => onCambio(opcion)}
            />
            {opcion ? "Sí" : "No"}
          </label>
        ))}
      </span>
    </fieldset>
  );
}

function BotonGuardar({ guardando, children }: { guardando: boolean; children: ReactNode }) {
  return (
    <Button type="submit" disabled={guardando} className={cn(GRADIENTE, "text-panel-tinta hover:brightness-110")}>
      {guardando ? "Guardando…" : children}
    </Button>
  );
}

function Problema({ children }: { children: string | null }) {
  return children ? (
    <p role="alert" className="text-sm text-red-300">
      {children}
    </p>
  ) : null;
}

interface PanelProps {
  inscripcion: Inscripcion;
  ficha: Ficha | null;
  /** El personal de ECM llena la ficha en nombre del participante. */
  esPersonal: boolean;
  /** Una inscripción cancelada solo se consulta. */
  soloLectura: boolean;
  onFicha: (ficha: Ficha) => void;
}

function PanelDatos({ inscripcion, ficha, soloLectura, onFicha }: PanelProps) {
  const [form, setForm] = useState<DatosFicha>(() => aFormulario(FICHA_VACIA, ficha));
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const cambiar = (cambio: Partial<DatosFicha>) => setForm((f) => ({ ...f, ...cambio }));
  const texto = (campo: keyof DatosFicha, label: string, maxLength: number, extra?: { opcional?: boolean; type?: string }) => (
    <Campo label={label} opcional={extra?.opcional}>
      {(id) => (
        <Input
          id={id}
          type={extra?.type ?? "text"}
          maxLength={maxLength}
          value={form[campo] as string}
          onChange={(e) => cambiar({ [campo]: e.target.value })}
        />
      )}
    </Campo>
  );

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const problema = errorFicha(form, todayISO());
    setError(problema);
    if (problema) return;
    setGuardando(true);
    try {
      onFicha(await fichaService.guardar(inscripcion, form));
      toast.success("Datos generales guardados");
    } catch (err) {
      setError(mensaje(err));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <form onSubmit={enviar} noValidate className="min-w-0">
      <fieldset disabled={soloLectura || guardando} className="min-w-0 space-y-6">
        <div className="grid sm:grid-cols-2 gap-4">
          <Campo label="Fecha de nacimiento">
            {(id) => (
              <Input
                id={id}
                type="date"
                max={todayISO()}
                value={form.fechaNacimiento}
                onChange={(e) => cambiar({ fechaNacimiento: e.target.value })}
              />
            )}
          </Campo>
          {texto("telefono", "Teléfono", 20, { type: "tel" })}
          {texto("nivelEducativo", "Nivel educativo", 60)}
          {texto("cargo", "Cargo", 100)}
          {texto("empresa", "Empresa", 200, { opcional: true })}
          {texto("areaTrabajo", "Área de trabajo", 60, { opcional: true })}
          {texto("sector", "Sector económico", 60, { opcional: true })}
        </div>

        <SiNo
          pregunta="¿Sabe leer y escribir?"
          valor={form.leeYEscribe}
          onCambio={(leeYEscribe) => cambiar({ leeYEscribe })}
        />

        <div className="space-y-4">
          <h3 className="font-semibold text-white">Seguridad social</h3>
          <div className="grid sm:grid-cols-2 gap-4">
            {texto("eps", "EPS", 80)}
            <Campo label="Régimen de salud">
              {(id) => (
                <Select value={form.regimen} onValueChange={(v) => cambiar({ regimen: v as Regimen })}>
                  <SelectTrigger id={id}>
                    <SelectValue placeholder="Selecciona el régimen" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(REGIMEN_LABEL).map(([valor, label]) => (
                      <SelectItem key={valor} value={valor}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </Campo>
            {texto("arl", "ARL", 80)}
            {texto("afp", "Fondo de pensiones", 80, { opcional: true })}
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="font-semibold text-white">En caso de emergencia</h3>
          <div className="grid sm:grid-cols-2 gap-4">
            {texto("contactoEmergencia", "Nombre del contacto", 150)}
            {texto("telefonoEmergencia", "Teléfono del contacto", 20, { type: "tel" })}
          </div>
        </div>

        <Problema>{error}</Problema>
        {!soloLectura && (
          <div className="flex justify-end">
            <BotonGuardar guardando={guardando}>Guardar datos generales</BotonGuardar>
          </div>
        )}
      </fieldset>
    </form>
  );
}

const GRUPOS = ["O", "A", "B", "AB"];

function PanelSalud({ inscripcion, ficha, esPersonal, soloLectura, onFicha }: PanelProps & { ficha: Ficha }) {
  const [texto, setTexto] = useState<TextoAutorizacion | null>(null);
  const [guardada, setGuardada] = useState<Salud | null>(null);
  const [form, setForm] = useState(SALUD_VACIA);
  const [autoriza, setAutoriza] = useState(false);
  const [fechaFirma, setFechaFirma] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [vez, setVez] = useState(0);

  useEffect(() => {
    let vigente = true;
    setError(null);
    Promise.all([fichaService.autorizacion(), fichaService.obtenerSalud(inscripcion)])
      .then(([t, s]) => {
        if (!vigente) return;
        setTexto(t);
        setGuardada(s);
        setForm(aFormulario(SALUD_VACIA, s));
      })
      .catch((e) => vigente && setError(mensaje(e)));
    return () => {
      vigente = false;
    };
  }, [inscripcion.id, vez]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!texto) {
    return error ? (
      <div className="space-y-3">
        <Problema>{error}</Problema>
        <Button variant="outline" size="sm" onClick={() => setVez((v) => v + 1)}>
          Reintentar
        </Button>
      </div>
    ) : (
      <p className="text-sm text-panel-texto">Cargando…</p>
    );
  }

  // El personal corrige datos ya autorizados sin tocar la autorización del participante
  const pideAutorizacion = !(esPersonal && guardada);
  const cambiar = (cambio: Partial<typeof SALUD_VACIA>) => setForm((f) => ({ ...f, ...cambio }));

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const problema = pideAutorizacion && !autoriza
      ? "Sin la autorización no se pueden guardar datos de salud"
      : pideAutorizacion && esPersonal && !fechaFirma
        ? "Indica la fecha en que el participante firmó la autorización"
        : errorSalud(form);
    setError(problema);
    if (problema) return;
    const datos: SaludRequest = saludParaEnviar(form);
    if (pideAutorizacion) {
      datos.autoriza = true;
      datos.versionAutorizacion = texto.version;
      if (esPersonal) datos.fechaFirma = fechaFirma;
    }
    setOcupado(true);
    try {
      const nueva = await fichaService.guardarSalud(inscripcion, datos);
      setGuardada(nueva);
      setForm(aFormulario(SALUD_VACIA, nueva));
      setAutoriza(false);
      onFicha({ ...ficha, saludRegistrada: true });
      toast.success("Datos de salud guardados");
    } catch (err) {
      setError(mensaje(err));
    } finally {
      setOcupado(false);
    }
  };

  const eliminar = async () => {
    setError(null);
    setOcupado(true);
    try {
      await fichaService.eliminarSalud(inscripcion);
      setGuardada(null);
      setForm(SALUD_VACIA);
      setFechaFirma("");
      onFicha({ ...ficha, saludRegistrada: false });
      toast.success("Datos de salud eliminados");
    } catch (err) {
      setError(mensaje(err));
    } finally {
      setConfirmando(false);
      setOcupado(false);
    }
  };

  if (soloLectura && !guardada) return <p className="text-sm text-panel-texto">No hay datos de salud guardados.</p>;

  const detalle = (campo: "alergias" | "medicamentos" | "lesionesRecientes" | "enfermedadesActuales", label: string, opcional = false) => (
    <Campo label={label} opcional={opcional}>
      {(id) => (
        <Textarea id={id} maxLength={300} value={form[campo]} onChange={(e) => cambiar({ [campo]: e.target.value })} />
      )}
    </Campo>
  );
  const lista = (campo: "grupoSanguineo" | "factorRh", label: string, opciones: string[][]) => (
    <Campo label={label} opcional>
      {(id) => (
        <Select value={form[campo]} onValueChange={(v) => cambiar({ [campo]: v })}>
          <SelectTrigger id={id}>
            <SelectValue placeholder="Selecciona" />
          </SelectTrigger>
          <SelectContent>
            {opciones.map(([valor, nombre]) => (
              <SelectItem key={valor} value={valor}>
                {nombre}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </Campo>
  );

  return (
    <div className="space-y-6">
      {guardada && (
        <p className="text-sm text-green-200">
          {guardada.medioAutorizacion === "APLICACION"
            ? "Autorizado por el participante en la aplicación"
            : "Autorizado en el formato firmado"}{" "}
          el {formatDateLong(guardada.fechaAutorizacion)}.
        </p>
      )}

      <form onSubmit={enviar} noValidate className="min-w-0">
        <fieldset disabled={soloLectura || ocupado} className="min-w-0 space-y-6">
          {pideAutorizacion && !soloLectura && (
            <div className="space-y-3 border border-panel-linea rounded-lg p-4 text-sm">
              <h3 className="font-semibold text-white">Autorización para usar los datos de salud</h3>
              <p className="leading-relaxed text-panel-texto">{texto.texto}</p>
              <label className="flex items-start gap-3 cursor-pointer text-white">
                <input
                  type="checkbox"
                  className="mt-0.5 w-4 h-4 shrink-0 accent-panel-menta"
                  checked={autoriza}
                  onChange={(e) => setAutoriza(e.target.checked)}
                />
                {esPersonal ? "Tengo el formato con esta autorización firmado por el participante" : "Leí el texto y autorizo"}
              </label>
              {esPersonal && autoriza && (
                <div className="sm:w-1/2">
                  <Campo label="Fecha de la firma">
                    {(id) => (
                      <Input
                        id={id}
                        type="date"
                        max={todayISO()}
                        value={fechaFirma}
                        onChange={(e) => setFechaFirma(e.target.value)}
                      />
                    )}
                  </Campo>
                </div>
              )}
            </div>
          )}

          {(guardada || autoriza) && (
            <>
              <div className="grid grid-cols-2 gap-4">
                {lista("grupoSanguineo", "Grupo sanguíneo", GRUPOS.map((g) => [g, g]))}
                {lista("factorRh", "Factor RH", [["+", "Positivo (+)"], ["-", "Negativo (−)"]])}
              </div>

              <div className="space-y-4">
                <SiNo pregunta="¿Tiene alergias?" valor={form.tieneAlergias} onCambio={(v) => cambiar({ tieneAlergias: v })} />
                {form.tieneAlergias && detalle("alergias", "¿Cuáles alergias?")}
                <SiNo
                  pregunta="¿Toma medicamentos?"
                  valor={form.tomaMedicamentos}
                  onCambio={(v) => cambiar({ tomaMedicamentos: v })}
                />
                {form.tomaMedicamentos && detalle("medicamentos", "¿Cuáles medicamentos?")}
                <SiNo
                  pregunta="¿El examen médico ocupacional lo declara apto?"
                  valor={form.examenMedicoApto}
                  onCambio={(v) => cambiar({ examenMedicoApto: v })}
                />
                <SiNo
                  pregunta="¿Consumió alcohol en las últimas 24 horas?"
                  valor={form.consumioAlcohol24h}
                  onCambio={(v) => cambiar({ consumioAlcohol24h: v })}
                />
                <SiNo
                  pregunta="¿Consumió sustancias psicoactivas en las últimas 24 horas?"
                  valor={form.consumioSustancias24h}
                  onCambio={(v) => cambiar({ consumioSustancias24h: v })}
                />
              </div>

              {detalle("lesionesRecientes", "Lesiones recientes", true)}
              {detalle("enfermedadesActuales", "Enfermedades actuales", true)}
            </>
          )}

          <Problema>{error}</Problema>
          {!soloLectura && (guardada || autoriza) && (
            <div className="flex justify-end">
              <BotonGuardar guardando={ocupado}>Guardar datos de salud</BotonGuardar>
            </div>
          )}
        </fieldset>
      </form>

      {guardada && (
        <div className="border-t border-panel-linea pt-4 flex flex-wrap items-center justify-between gap-3">
          {confirmando ? (
            <>
              <p className="text-sm text-white">Se borrarán los datos de salud y no se podrán recuperar.</p>
              <div className="flex gap-2">
                <Button type="button" size="sm" variant="outline" disabled={ocupado} onClick={() => setConfirmando(false)}>
                  Conservarlos
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={ocupado}
                  onClick={eliminar}
                  className="border-red-400/40 text-red-300 hover:bg-red-400/10"
                >
                  Borrar datos de salud
                </Button>
              </div>
            </>
          ) : (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="text-red-300 hover:bg-red-400/10"
              onClick={() => setConfirmando(true)}
            >
              {esPersonal ? "El participante retiró su autorización" : "Retirar mi autorización"}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

function PanelDocumentos({ inscripcion, ficha, esPersonal, soloLectura, onFicha }: PanelProps & { ficha: Ficha }) {
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const { requisitos } = ficha;
  const recibidos = requisitos.filter((r) => r.entregado);

  if (requisitos.length === 0) return <p className="text-sm text-panel-texto">Este curso no pide documentos.</p>;

  const marcar = async (codigo: string, entregado: boolean) => {
    const codigos = recibidos.map((r) => r.codigo).filter((c) => c !== codigo);
    setError(null);
    setGuardando(true);
    try {
      onFicha(await fichaService.marcarRequisitos(inscripcion, entregado ? [...codigos, codigo] : codigos));
    } catch (e) {
      setError(mensaje(e));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-panel-texto">
        {recibidos.length} de {requisitos.length} documentos recibidos.
        {!esPersonal && " ECM los marca cuando los recibe."}
      </p>
      <ul className="divide-y divide-panel-linea">
        {requisitos.map((r) => (
          <li key={r.codigo} className="py-3 text-sm">
            {esPersonal ? (
              <label className="flex items-start gap-3 cursor-pointer text-white">
                <input
                  type="checkbox"
                  className="mt-0.5 w-4 h-4 shrink-0 accent-panel-menta"
                  checked={r.entregado}
                  disabled={guardando || soloLectura}
                  onChange={(e) => marcar(r.codigo, e.target.checked)}
                />
                {r.descripcion}
              </label>
            ) : (
              <div className="flex items-start justify-between gap-4">
                <span className="text-white">{r.descripcion}</span>
                <span className={cn("shrink-0", r.entregado ? "text-green-200" : "text-panel-texto")}>
                  {r.entregado ? "Recibido" : "Pendiente"}
                </span>
              </div>
            )}
          </li>
        ))}
      </ul>
      <Problema>{error}</Problema>
    </div>
  );
}

interface FichaDialogProps {
  inscripcion: Inscripcion;
  role: UserRole;
  onCerrar: () => void;
}

export function FichaDialog({ inscripcion, role, onCerrar }: FichaDialogProps) {
  // undefined: cargando; null: todavía no se ha llenado
  const [ficha, setFicha] = useState<Ficha | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [vez, setVez] = useState(0);
  // Los datos de salud solo se piden al abrir su pestaña; después no se pierde lo escrito al cambiar de una a otra
  const [verSalud, setVerSalud] = useState(false);
  const esPersonal = role !== "participante";
  const soloLectura = !inscripcionActiva(inscripcion);

  useEffect(() => {
    let vigente = true;
    setError(null);
    fichaService
      .obtener(inscripcion)
      .then((f) => vigente && setFicha(f))
      .catch((e) => vigente && setError(mensaje(e)));
    return () => {
      vigente = false;
    };
  }, [inscripcion.id, vez]); // eslint-disable-line react-hooks/exhaustive-deps

  const panel = { inscripcion, esPersonal, soloLectura, onFicha: setFicha };
  const primero = (
    <p className="text-sm text-panel-texto">
      {soloLectura ? "La ficha no se llenó antes de cancelar la inscripción." : "Primero guarda los datos generales."}
    </p>
  );

  return (
    <Dialog open onOpenChange={(v) => !v && onCerrar()}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Ficha de inscripción</DialogTitle>
          <DialogDescription>
            {inscripcion.nombreUsuario} · {inscripcion.nombreCurso}
          </DialogDescription>
        </DialogHeader>

        {soloLectura && (
          <p className="text-sm text-amber-200">
            La inscripción está cancelada: la ficha no se puede cambiar, pero sí se pueden borrar los datos de salud.
          </p>
        )}

        {ficha === undefined ? (
          error ? (
            <div className="space-y-3">
              <Problema>{error}</Problema>
              <Button variant="outline" size="sm" onClick={() => setVez((v) => v + 1)}>
                Reintentar
              </Button>
            </div>
          ) : (
            <p className="text-sm text-panel-texto">Cargando…</p>
          )
        ) : (
          <Tabs defaultValue="datos" onValueChange={(v) => v === "salud" && setVerSalud(true)} className="min-w-0 gap-5">
            <TabsList className="w-full">
              <TabsTrigger value="datos">Datos generales</TabsTrigger>
              <TabsTrigger value="salud">Salud</TabsTrigger>
              <TabsTrigger value="documentos">Documentos</TabsTrigger>
            </TabsList>
            <TabsContent value="datos" forceMount className="data-[state=inactive]:hidden">
              {soloLectura && !ficha ? primero : <PanelDatos ficha={ficha} {...panel} />}
            </TabsContent>
            <TabsContent value="salud" forceMount={verSalud || undefined} className="data-[state=inactive]:hidden">
              {ficha ? <PanelSalud ficha={ficha} {...panel} /> : primero}
            </TabsContent>
            <TabsContent value="documentos">{ficha ? <PanelDocumentos ficha={ficha} {...panel} /> : primero}</TabsContent>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}

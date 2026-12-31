import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, CircleCheck } from "lucide-react";
import logoECM from "figma:asset/7c493e705c8937b276f08841602854180eaa99e0.png";
import { Button } from "./ui/button";
import { cn } from "./ui/utils";
import { CamposDatosFicha } from "./CamposDatosFicha";
import { Problema, mensaje } from "./CamposFicha";
import { CamposPersona } from "./CamposPersona";
import { formatDateLong, todayISO } from "../lib/dates";
import { GRADIENTE } from "../lib/panel";
import { errorPersona, type DatosPersona } from "../models/cuenta";
import { FICHA_VACIA, errorFicha, type DatosFicha, type TextoAutorizacion } from "../models/ficha";
import type { CursoAbierto } from "../models/preinscripcion";
import { usaBackend } from "../services/http";
import { preinscripcionService } from "../services/preinscripcionService";

const PERSONA_VACIA: DatosPersona = { tipoDocumento: "CC", numeroDocumento: "", nombre: "", apellido: "", correo: "" };

const fechas = (c: CursoAbierto) =>
  c.fechaInicio.slice(0, 10) === c.fechaFin.slice(0, 10)
    ? formatDateLong(c.fechaInicio)
    : `Del ${formatDateLong(c.fechaInicio)} al ${formatDateLong(c.fechaFin)}`;

interface PreinscripcionProps {
  /** Curso del enlace, o "todos". */
  curso: number | "todos";
  onSalir: () => void;
}

/** Formulario público de inscripción: no necesita cuenta y ECM lo revisa después. */
export function Preinscripcion({ curso, onSalir }: PreinscripcionProps) {
  const [cursos, setCursos] = useState<CursoAbierto[] | null>(null);
  const [autorizacion, setAutorizacion] = useState<TextoAutorizacion | null>(null);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [vez, setVez] = useState(0);
  const [idCurso, setIdCurso] = useState<number | null>(null);
  const [persona, setPersona] = useState(PERSONA_VACIA);
  const [ficha, setFicha] = useState<DatosFicha>(FICHA_VACIA);
  const [autoriza, setAutoriza] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [enviada, setEnviada] = useState(false);
  const titulo = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let vigente = true;
    setErrorCarga(null);
    Promise.all([preinscripcionService.cursosAbiertos(), preinscripcionService.autorizacion()])
      .then(([lista, texto]) => {
        if (!vigente) return;
        setCursos(lista);
        setAutorizacion(texto);
        setIdCurso(lista.find((c) => c.id === curso && c.conCupo)?.id ?? null);
      })
      .catch((e) => vigente && setErrorCarga(mensaje(e)));
    return () => {
      vigente = false;
    };
  }, [curso, vez]);

  useEffect(() => {
    if (!enviada) return;
    window.scrollTo(0, 0);
    titulo.current?.focus();
  }, [enviada]);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const problema =
      idCurso === null
        ? "Elige un curso"
        : (errorPersona(persona) ??
          errorFicha(ficha, todayISO()) ??
          (autoriza ? null : "Para enviar la solicitud debes autorizar el uso de tus datos"));
    setError(problema);
    if (problema || idCurso === null || !autorizacion) return;
    setEnviando(true);
    try {
      await preinscripcionService.enviar({
        ...persona,
        correo: persona.correo.trim(),
        idCurso,
        datos: ficha,
        autoriza: true,
        versionAutorizacion: autorizacion.version,
      });
      setEnviada(true);
    } catch (err) {
      setError(mensaje(err));
    } finally {
      setEnviando(false);
    }
  };

  const elegido = cursos?.find((c) => c.id === idCurso);
  const pedido = curso === "todos" ? undefined : cursos?.find((c) => c.id === curso);
  const avisoCurso =
    curso === "todos" || !cursos?.length || pedido?.conCupo
      ? null
      : pedido
        ? "El curso de este enlace ya no tiene cupos. Puedes elegir otro."
        : "El curso de este enlace ya no recibe inscripciones. Puedes elegir otro.";

  return (
    <div className="min-h-screen bg-panel-fondo">
      {!usaBackend && (
        <p className="bg-amber-400/10 border-b border-amber-400/40 px-4 py-2 text-center text-sm text-amber-200">
          Modo demostración: no escribas datos reales. Nada se envía ni se guarda.
        </p>
      )}
      <main className="max-w-3xl mx-auto px-4 py-6 sm:py-10 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <img src={logoECM} alt="ECM Training Center" className="h-14 w-auto bg-white rounded-lg p-1.5" />
          <Button variant="ghost" size="sm" onClick={onSalir}>
            <ArrowLeft className="w-4 h-4" /> Ya tengo cuenta
          </Button>
        </div>

        {enviada ? (
          <section className="bg-panel-tarjeta border border-panel-linea rounded-xl p-6 sm:p-8 space-y-4">
            <CircleCheck aria-hidden="true" className="w-10 h-10 text-panel-menta" />
            <h1 ref={titulo} tabIndex={-1} className="text-2xl font-bold text-white outline-none">
              Recibimos tu solicitud
            </h1>
            <p className="text-white break-words">
              {elegido?.nombreCurso} · {elegido && fechas(elegido)}
            </p>
            <p className="text-panel-texto">
              Todavía no estás inscrito. ECM revisará tus datos y te contactará al teléfono o al correo que escribiste para
              confirmar el cupo, el pago y los documentos.
            </p>
            <p className="text-sm text-panel-texto">
              Si ya habías enviado una solicitud para este curso, se revisará la primera. Para corregirla, comunícate con ECM.
            </p>
            <Button variant="outline" onClick={onSalir}>
              Ir al inicio de sesión
            </Button>
          </section>
        ) : (
          <>
            <div>
              <h1 className="text-3xl font-bold text-white">Inscríbete en un curso</h1>
              <p className="mt-2 text-panel-texto">
                Llena tus datos, sin crear una cuenta. ECM revisa la solicitud y te contacta para confirmar el cupo.
              </p>
            </div>

            {errorCarga ? (
              <div className="space-y-3">
                <Problema>{errorCarga}</Problema>
                <Button variant="outline" size="sm" onClick={() => setVez((v) => v + 1)}>
                  Reintentar
                </Button>
              </div>
            ) : !cursos || !autorizacion ? (
              <p className="text-panel-texto">Cargando…</p>
            ) : cursos.length === 0 ? (
              <p className="bg-panel-tarjeta border border-panel-linea rounded-xl p-8 text-center text-panel-texto">
                Por ahora no hay cursos con inscripciones abiertas.
              </p>
            ) : (
              <form
                onSubmit={enviar}
                noValidate
                className="bg-panel-tarjeta border border-panel-linea rounded-xl p-5 sm:p-8"
              >
                <fieldset disabled={enviando} className="min-w-0 space-y-8">
                  <fieldset className="min-w-0 space-y-3">
                    <legend className="text-lg font-semibold text-white">Curso</legend>
                    {avisoCurso && <p className="text-sm text-amber-200">{avisoCurso}</p>}
                    {cursos.map((c) => (
                      <label
                        key={c.id}
                        className={cn(
                          "flex items-start gap-3 rounded-lg border p-4",
                          idCurso === c.id ? "border-panel-menta bg-panel-menta/10" : "border-panel-linea",
                          c.conCupo ? "cursor-pointer hover:border-panel-menta" : "opacity-60",
                        )}
                      >
                        <input
                          type="radio"
                          name="curso"
                          className="mt-1 w-4 h-4 shrink-0 accent-panel-menta"
                          disabled={!c.conCupo}
                          checked={idCurso === c.id}
                          onChange={() => setIdCurso(c.id)}
                        />
                        <span className="min-w-0">
                          <span className="block font-medium text-white break-words">{c.nombreCurso}</span>
                          <span className="block text-sm text-panel-texto break-words">
                            {fechas(c)} · {c.lugar}
                            {c.duracionHoras ? ` · ${c.duracionHoras} horas` : ""}
                          </span>
                          {!c.conCupo && <span className="block text-sm text-amber-200">Sin cupos</span>}
                        </span>
                      </label>
                    ))}
                  </fieldset>

                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold text-white">Tus datos</h2>
                    <CamposPersona form={persona} onCambio={(c) => setPersona((p) => ({ ...p, ...c }))} />
                    <CamposDatosFicha form={ficha} onCambio={(c) => setFicha((f) => ({ ...f, ...c }))} />
                  </section>

                  <section className="space-y-3 border border-panel-linea rounded-lg p-4 text-sm">
                    <h2 className="font-semibold text-white">Autorización para usar tus datos</h2>
                    <p className="leading-relaxed text-panel-texto">{autorizacion.texto}</p>
                    <label className="flex items-start gap-3 cursor-pointer text-white">
                      <input
                        type="checkbox"
                        className="mt-0.5 w-4 h-4 shrink-0 accent-panel-menta"
                        checked={autoriza}
                        onChange={(e) => setAutoriza(e.target.checked)}
                      />
                      Leí el texto y autorizo
                    </label>
                  </section>

                  <Problema>{error}</Problema>
                  <Button
                    type="submit"
                    disabled={enviando}
                    className={cn(GRADIENTE, "w-full sm:w-auto text-panel-tinta hover:brightness-110")}
                  >
                    {enviando ? "Enviando…" : "Enviar solicitud"}
                  </Button>
                </fieldset>
              </form>
            )}
          </>
        )}
      </main>
    </div>
  );
}

import { useEffect, useState } from "react";
import { Award, ShieldCheck } from "lucide-react";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog";
import { DiplomaDialog } from "./DiplomaDialog";
import { VerificarCertificado } from "./VerificarCertificado";
import { cursosService } from "../services/cursosService";
import { formatDateLong, todayISO } from "../lib/dates";
import type { Certificado } from "../models/reglas";
import type { SessionUser } from "../lib/roles";

/** Certificados reales del participante: los emite SIGRE cuando el instructor registra una nota aprobatoria. */
export function MisCertificados({ user }: { user: SessionUser }) {
  const [certificados, setCertificados] = useState<Certificado[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [viendo, setViendo] = useState<number | null>(null);
  const [verificando, setVerificando] = useState<string | null>(null);

  useEffect(() => {
    let vigente = true;
    cursosService
      .inscripcionesDeUsuario(user.idUsuario)
      .then((lista) => vigente && setCertificados(lista.flatMap((i) => (i.certificado ? [i.certificado] : []))))
      .catch((e) => vigente && setError(e instanceof Error ? e.message : "No se pudieron cargar los certificados"));
    return () => {
      vigente = false;
    };
  }, [user.idUsuario]);

  const hoy = todayISO();

  return (
    <div className="p-4 sm:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-white">Mis certificados</h1>
          <p className="mt-2 text-panel-texto">
            Se emiten al aprobar un curso. Cada uno lleva un código SHA-256 que permite comprobar que no fue alterado.
          </p>
        </div>

        {error && <p className="text-red-300">{error}</p>}
        {!error && certificados === null && <p className="text-panel-texto">Cargando certificados…</p>}
        {certificados?.length === 0 && (
          <p className="bg-panel-tarjeta rounded-xl p-6 shadow-md border border-panel-linea text-panel-texto">
            Aún no tienes certificados. Aparecerán aquí cuando apruebes un curso.
          </p>
        )}

        <ul className="grid gap-4 md:grid-cols-2">
          {certificados?.map((c) => {
            const vigente = c.fechaVencimiento >= hoy;
            return (
              <li key={c.numero} className="bg-panel-tarjeta rounded-xl p-5 shadow-md border border-panel-linea space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Award className="w-5 h-5 text-panel-menta shrink-0" />
                    <p className="font-semibold text-white">{c.nombreCurso}</p>
                  </div>
                  <Badge className={vigente ? "bg-green-400/20 text-green-200" : "bg-red-400/20 text-red-200"}>
                    {vigente ? "Vigente" : "Vencido"}
                  </Badge>
                </div>
                <p className="font-mono text-sm text-white">{c.numero}</p>
                <p className="text-sm text-panel-texto">
                  Nota {c.notaDefinitiva.toFixed(2)} · {c.duracionHoras} horas
                  <br />
                  Expedido el {formatDateLong(c.fechaExpedicion)} · vence el {formatDateLong(c.fechaVencimiento)}
                </p>
                <p className="font-mono text-xs text-panel-texto break-all" title="Hash SHA-256">
                  {c.hash}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => setViendo(c.idInscripcion)}>
                    <Award className="w-4 h-4" /> Ver diploma
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setVerificando(c.numero)}>
                    <ShieldCheck className="w-4 h-4" /> Verificar
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {viendo !== null && <DiplomaDialog diploma={viendo} onCerrar={() => setViendo(null)} />}

      <Dialog open={verificando !== null} onOpenChange={(o) => !o && setVerificando(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Verificar certificado</DialogTitle>
            <DialogDescription>Es la misma consulta que puede hacer cualquier empresa.</DialogDescription>
          </DialogHeader>
          {verificando && <VerificarCertificado numeroInicial={verificando} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

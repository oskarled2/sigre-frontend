import { useState, type FormEvent } from "react";
import { ShieldCheck, ShieldAlert } from "lucide-react";
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import { cursosService } from "../services/cursosService";
import { formatDateLong } from "../lib/dates";
import type { ResultadoVerificacion } from "../models/reglas";

/**
 * Consulta pública de certificados: una empresa escribe el número y SIGRE confirma
 * que existe, que sus datos no fueron alterados (hash SHA-256) y si sigue vigente.
 */
export function VerificarCertificado({ numeroInicial = "" }: { numeroInicial?: string }) {
  const [numero, setNumero] = useState(numeroInicial);
  const [resultado, setResultado] = useState<ResultadoVerificacion | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [consultando, setConsultando] = useState(false);

  const consultar = async (e: FormEvent) => {
    e.preventDefault();
    setConsultando(true);
    setResultado(null);
    setError(null);
    try {
      setResultado(await cursosService.verificarCertificado(numero));
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo verificar");
    } finally {
      setConsultando(false);
    }
  };

  const valido = resultado && resultado.integro && resultado.vigente;

  return (
    <div className="space-y-4">
      <form onSubmit={consultar} className="flex gap-2">
        <label htmlFor="numero-certificado" className="sr-only">
          Número del certificado
        </label>
        <Input
          id="numero-certificado"
          value={numero}
          onChange={(e) => setNumero(e.target.value)}
          placeholder="CERT-TSA-2026-000000"
          className="font-mono"
          required
        />
        <Button type="submit" disabled={consultando} className="bg-gradient-to-r from-panel-menta to-panel-cian text-panel-tinta hover:brightness-110">
          Verificar
        </Button>
      </form>

      {error && (
        <p role="alert" className="text-sm text-red-300">
          {error}
        </p>
      )}

      {resultado && (
        <div
          role="status"
          className={`rounded-lg border p-4 space-y-2 ${valido ? "border-green-400/40 bg-green-400/10" : "border-red-400/40 bg-red-400/10"}`}
        >
          <p className={`flex items-center gap-2 font-semibold ${valido ? "text-green-200" : "text-red-200"}`}>
            {valido ? <ShieldCheck className="w-5 h-5" /> : <ShieldAlert className="w-5 h-5" />}
            {!resultado.integro
              ? "Certificado alterado: los datos no coinciden con la firma"
              : resultado.vigente
                ? "Certificado auténtico y vigente"
                : "Certificado auténtico, pero vencido"}
          </p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm text-white">
            <dt className="font-medium">Titular</dt>
            <dd>{resultado.certificado.nombreUsuario}</dd>
            <dt className="font-medium">Curso</dt>
            <dd>
              {resultado.certificado.nombreCurso} ({resultado.certificado.duracionHoras} h)
            </dd>
            <dt className="font-medium">Nota</dt>
            <dd>{resultado.certificado.notaDefinitiva.toFixed(2)}</dd>
            <dt className="font-medium">Expedido</dt>
            <dd>{formatDateLong(resultado.certificado.fechaExpedicion)}</dd>
            <dt className="font-medium">Vence</dt>
            <dd>{formatDateLong(resultado.certificado.fechaVencimiento)}</dd>
            <dt className="font-medium">Hash</dt>
            <dd className="font-mono text-xs break-all">{resultado.certificado.hash}</dd>
          </dl>
        </div>
      )}
    </div>
  );
}

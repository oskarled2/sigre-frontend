import type { Certificado } from "./reglas";

/** Certificado en el listado de la administración y de los instructores. */
export interface CertificadoEmitido
  extends Pick<
    Certificado,
    "numero" | "idInscripcion" | "nombreUsuario" | "nombreCurso" | "notaDefinitiva" | "fechaExpedicion" | "fechaVencimiento"
  > {
  nombreInstructor: string;
  vigente: boolean;
  /** Los datos guardados coinciden con el hash; si no, el diploma no se puede generar. */
  integro: boolean;
}

export interface FiltroCertificados {
  /** Titular, curso o número; con servidor, también el documento. */
  buscar?: string;
  vigente?: boolean;
  /** Empieza en 0. */
  pagina?: number;
  tamano?: number;
}

export type EstadoCertificado = "Vigente" | "Vencido" | "Alterado";

export const estadoCertificado = (c: Pick<CertificadoEmitido, "vigente" | "integro">): EstadoCertificado =>
  !c.integro ? "Alterado" : c.vigente ? "Vigente" : "Vencido";

export function certificadosACsv(certificados: CertificadoEmitido[]): string {
  const filas = certificados.map((c) => [
    c.numero,
    c.nombreUsuario,
    c.nombreCurso,
    c.nombreInstructor,
    c.notaDefinitiva.toFixed(2).replace(".", ","),
    c.fechaExpedicion,
    c.fechaVencimiento,
    estadoCertificado(c),
  ]);
  return aCsv([["Número", "Participante", "Curso", "Instructor", "Nota", "Expedición", "Vencimiento", "Estado"], ...filas]);
}

/** CSV para Excel en español: punto y coma, y marca UTF-8 para que se lean las tildes. */
function aCsv(filas: string[][]): string {
  const celda = (valor: string) => {
    // Excel ejecuta como fórmula lo que empieza por estos signos
    const seguro = /^[=+\-@\t\r]/.test(valor) ? `'${valor}` : valor;
    return `"${seguro.replace(/"/g, '""')}"`;
  };
  return "\uFEFF" + filas.map((f) => f.map(celda).join(";")).join("\r\n");
}

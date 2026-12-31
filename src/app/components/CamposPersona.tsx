import { Input } from "./ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Campo } from "./CamposFicha";
import {
  NIVELES_ARL,
  TIPO_DOCUMENTO_LABEL,
  type Arl,
  type DatosPersona,
  type TipoDocumento,
} from "../models/cuenta";

const texto = (label: string, valor: string, onCambio: (v: string) => void, maxLength: number, type = "text") => (
  <Campo label={label}>
    {(id) => (
      <Input id={id} type={type} maxLength={maxLength} value={valor} onChange={(e) => onCambio(e.target.value)} />
    )}
  </Campo>
);

/** Nombre, documento y correo. */
export function CamposPersona({ form, onCambio }: { form: DatosPersona; onCambio: (c: Partial<DatosPersona>) => void }) {
  return (
    <div className="grid sm:grid-cols-2 gap-4">
      {texto("Nombres", form.nombre, (nombre) => onCambio({ nombre }), 100)}
      {texto("Apellidos", form.apellido, (apellido) => onCambio({ apellido }), 100)}
      <Campo label="Tipo de documento">
        {(id) => (
          <Select value={form.tipoDocumento} onValueChange={(v) => onCambio({ tipoDocumento: v as TipoDocumento })}>
            <SelectTrigger id={id}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(TIPO_DOCUMENTO_LABEL).map(([valor, label]) => (
                <SelectItem key={valor} value={valor}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </Campo>
      {texto("Número de documento", form.numeroDocumento, (numeroDocumento) => onCambio({ numeroDocumento }), 30)}
      <div className="sm:col-span-2">
        {texto("Correo electrónico", form.correo, (correo) => onCambio({ correo }), 100, "email")}
      </div>
    </div>
  );
}

/** Cobertura de la ARL. */
export function CamposArl({ arl, onCambio }: { arl: Arl; onCambio: (c: Partial<Arl>) => void }) {
  return (
    <div className="grid sm:grid-cols-2 gap-4">
      {texto("Nombre de la ARL", arl.nombre, (nombre) => onCambio({ nombre }), 100)}
      <Campo label="Nivel de riesgo">
        {(id) => (
          <Select value={arl.nivelRiesgo} onValueChange={(nivelRiesgo) => onCambio({ nivelRiesgo })}>
            <SelectTrigger id={id}>
              <SelectValue placeholder="Selecciona el nivel" />
            </SelectTrigger>
            <SelectContent>
              {NIVELES_ARL.map((n) => (
                <SelectItem key={n} value={n}>
                  Nivel {n}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </Campo>
      {texto("Cobertura desde", arl.inicio, (inicio) => onCambio({ inicio }), 10, "date")}
      {texto("Cobertura hasta", arl.fin, (fin) => onCambio({ fin }), 10, "date")}
    </div>
  );
}

import { Input } from "./ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Campo, SiNo } from "./CamposFicha";
import { todayISO } from "../lib/dates";
import { REGIMEN_LABEL, type DatosFicha, type Regimen } from "../models/ficha";

interface CamposDatosFichaProps {
  form: DatosFicha;
  onCambio: (cambio: Partial<DatosFicha>) => void;
}

/** Datos generales de la ficha: los usan la ficha y la preinscripción. */
export function CamposDatosFicha({ form, onCambio }: CamposDatosFichaProps) {
  const texto = (campo: keyof DatosFicha, label: string, maxLength: number, extra?: { opcional?: boolean; type?: string }) => (
    <Campo label={label} opcional={extra?.opcional}>
      {(id) => (
        <Input
          id={id}
          type={extra?.type ?? "text"}
          maxLength={maxLength}
          value={form[campo] as string}
          onChange={(e) => onCambio({ [campo]: e.target.value })}
        />
      )}
    </Campo>
  );

  return (
    <>
      <div className="grid sm:grid-cols-2 gap-4">
        <Campo label="Fecha de nacimiento">
          {(id) => (
            <Input
              id={id}
              type="date"
              max={todayISO()}
              value={form.fechaNacimiento}
              onChange={(e) => onCambio({ fechaNacimiento: e.target.value })}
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
        onCambio={(leeYEscribe) => onCambio({ leeYEscribe })}
      />

      <div className="space-y-4">
        <h3 className="font-semibold text-white">Seguridad social</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          {texto("eps", "EPS", 80)}
          <Campo label="Régimen de salud">
            {(id) => (
              <Select value={form.regimen} onValueChange={(v) => onCambio({ regimen: v as Regimen })}>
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
    </>
  );
}

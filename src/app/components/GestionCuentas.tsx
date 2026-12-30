import { useCallback, useEffect, useRef, useState } from "react";
import { Copy, KeyRound, Pencil, Plus, Search, UserCheck, UserX } from "lucide-react";
import { toast } from "sonner@2.0.3";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog";
import { Input } from "./ui/input";
import { cn } from "./ui/utils";
import { CuentaDialog } from "./CuentaDialog";
import { formatDateShort, todayISO } from "../lib/dates";
import { GRADIENTE } from "../lib/panel";
import { nombreCompleto, type Cuenta, type CuentaRequest, type Pagina, type RolCuenta } from "../models/cuenta";
import { cuentasService, type CuentaConClave } from "../services/cuentasService";

const POR_PAGINA = 10;
const ESPERA_BUSQUEDA = 300;

const TEXTOS: Record<RolCuenta, { titulo: string; detalle: string; nuevo: string; vacio: string }> = {
  ASISTENTE: {
    titulo: "Participantes",
    detalle: "Cuentas de las personas que se inscriben en los cursos y su afiliación a la ARL.",
    nuevo: "Nuevo participante",
    vacio: "No hay participantes con esa búsqueda",
  },
  INSTRUCTOR: {
    titulo: "Instructores",
    detalle: "Cuentas de los instructores y su licencia SST. Sin licencia vigente no se les puede asignar un curso.",
    nuevo: "Nuevo instructor",
    vacio: "No hay instructores con esa búsqueda",
  },
};

const mensaje = (e: unknown) => (e instanceof Error ? e.message : "Ocurrió un error. Inténtalo de nuevo");

/** Resumen de la licencia o la ARL; vencida se muestra en rojo. */
function Respaldo({ cuenta }: { cuenta: Cuenta }) {
  const { licencia, arl } = cuenta;
  const fin = licencia?.vencimiento ?? arl?.fin;
  if (!fin) return <span className="text-panel-texto">{cuenta.rol === "INSTRUCTOR" ? "Sin licencia" : "Sin ARL"}</span>;
  const vencida = fin < todayISO();
  return (
    <span>
      {licencia ? `${licencia.especialidad} · ${licencia.numero}` : `${arl!.nombre} · nivel ${arl!.nivelRiesgo}`}
      <span className={cn("block text-xs", vencida ? "text-red-300" : "text-panel-texto")}>
        {vencida ? "Venció" : "Vence"} el {formatDateShort(fin)}
      </span>
    </span>
  );
}

type Confirmacion = { accion: "clave" | "desactivar"; cuenta: Cuenta };

/** Directorio de cuentas del backend para el administrador. */
export function GestionCuentas({ rol }: { rol: RolCuenta }) {
  const t = TEXTOS[rol];
  const [texto, setTexto] = useState("");
  const [filtro, setFiltro] = useState({ buscar: "", pagina: 0 });
  const [datos, setDatos] = useState<Pagina<Cuenta> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editando, setEditando] = useState<Cuenta | "nueva" | null>(null);
  const [confirmando, setConfirmando] = useState<Confirmacion | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [entrega, setEntrega] = useState<CuentaConClave | null>(null);
  const ultimaCarga = useRef(0);

  const cargar = useCallback(async () => {
    // Las respuestas pueden llegar en desorden mientras se escribe: solo vale la última
    const carga = ++ultimaCarga.current;
    try {
      const pagina = await cuentasService.buscar({ rol, ...filtro, tamano: POR_PAGINA });
      if (carga !== ultimaCarga.current) return;
      setDatos(pagina);
      setError(null);
    } catch (e) {
      if (carga !== ultimaCarga.current) return;
      setDatos(null); // no dejar a la vista resultados de otra búsqueda
      setError(mensaje(e));
    }
  }, [rol, filtro]);

  useEffect(() => {
    cargar();
    return () => {
      ultimaCarga.current++;
    };
  }, [cargar]);

  useEffect(() => {
    const espera = setTimeout(
      () => setFiltro((f) => (f.buscar === texto.trim() ? f : { buscar: texto.trim(), pagina: 0 })),
      ESPERA_BUSQUEDA,
    );
    return () => clearTimeout(espera);
  }, [texto]);

  const guardar = async (solicitud: CuentaRequest) => {
    if (editando === "nueva") {
      setEntrega(await cuentasService.crear(solicitud));
    } else if (editando) {
      await cuentasService.actualizar(editando.id, solicitud);
      toast.success("Cambios guardados");
    }
    setEditando(null);
    cargar();
  };

  const cambiarEstado = async (cuenta: Cuenta, activo: boolean) => {
    await cuentasService.cambiarEstado(cuenta.id, activo);
    toast.success(activo ? "Cuenta activada" : "Cuenta desactivada", { description: nombreCompleto(cuenta) });
  };

  const ejecutar = async (accion: () => Promise<void>) => {
    setOcupado(true);
    try {
      await accion();
      setConfirmando(null);
    } catch (e) {
      toast.error("No se pudo completar", { description: mensaje(e) });
    } finally {
      setOcupado(false);
      cargar();
    }
  };

  const confirmar = ({ accion, cuenta }: Confirmacion) =>
    ejecutar(async () => {
      if (accion === "desactivar") await cambiarEstado(cuenta, false);
      else setEntrega(await cuentasService.asignarClaveTemporal(cuenta.id));
    });

  const copiar = async (clave: string) => {
    try {
      await navigator.clipboard.writeText(clave);
      toast.success("Contraseña copiada");
    } catch {
      toast.error("No se pudo copiar", { description: "Selecciónala y cópiala a mano" });
    }
  };

  return (
    <div className="p-4 sm:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-3xl font-bold text-white">{t.titulo}</h1>
            <p className="mt-2 text-panel-texto">{t.detalle}</p>
          </div>
          <Button className={cn(GRADIENTE, "text-panel-tinta hover:brightness-110")} onClick={() => setEditando("nueva")}>
            <Plus className="w-4 h-4" /> {t.nuevo}
          </Button>
        </div>

        <div className="relative max-w-md">
          <Search aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-panel-texto" />
          <Input
            type="search"
            aria-label={`Buscar ${t.titulo.toLowerCase()}`}
            placeholder="Nombre, documento o correo"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            className="pl-10"
          />
        </div>

        {error && (
          <p role="alert" className="text-sm text-red-300">
            {error}{" "}
            <button className="font-semibold underline" onClick={cargar}>
              Reintentar
            </button>
          </p>
        )}

        {!datos && !error && <p className="text-panel-texto">Cargando…</p>}

        {datos && (
          <>
            <p role="status" className="text-sm text-panel-texto">
              {datos.total === 1 ? "1 cuenta" : `${datos.total} cuentas`}
            </p>
            <ul className="bg-panel-tarjeta rounded-xl border border-panel-linea divide-y divide-panel-linea">
              {datos.elementos.length === 0 && <li className="p-8 text-center text-panel-texto">{t.vacio}</li>}
              {datos.elementos.map((c) => (
                <li
                  key={c.id}
                  className="p-4 grid gap-3 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto] md:items-center"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-white break-words">
                      {nombreCompleto(c)}{" "}
                      {!c.activo && (
                        <Badge variant="secondary" className="bg-red-400/20 text-red-200">
                          Desactivada
                        </Badge>
                      )}
                      {c.activo && c.debeCambiarClave && (
                        <Badge variant="secondary" className="bg-amber-400/20 text-amber-200">
                          Aún no entra
                        </Badge>
                      )}
                    </p>
                    <p className="text-sm text-panel-texto break-words">
                      {c.tipoDocumento} {c.numeroDocumento} · {c.correo}
                    </p>
                  </div>
                  <div className="text-sm min-w-0 break-words">
                    <Respaldo cuenta={c} />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" aria-label={`Editar a ${nombreCompleto(c)}`} onClick={() => setEditando(c)}>
                      <Pencil className="w-4 h-4" /> Editar
                    </Button>
                    {c.activo ? (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          aria-label={`Nueva contraseña para ${nombreCompleto(c)}`}
                          onClick={() => setConfirmando({ accion: "clave", cuenta: c })}
                        >
                          <KeyRound className="w-4 h-4" /> Contraseña
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-red-300 hover:text-red-200 hover:bg-red-400/10"
                          aria-label={`Desactivar a ${nombreCompleto(c)}`}
                          onClick={() => setConfirmando({ accion: "desactivar", cuenta: c })}
                        >
                          <UserX className="w-4 h-4" /> Desactivar
                        </Button>
                      </>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={ocupado}
                        aria-label={`Activar a ${nombreCompleto(c)}`}
                        onClick={() => ejecutar(() => cambiarEstado(c, true))}
                      >
                        <UserCheck className="w-4 h-4" /> Activar
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            {datos.totalPaginas > 1 && (
              <nav aria-label="Páginas" className="flex items-center justify-between gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={filtro.pagina === 0}
                  onClick={() => setFiltro((f) => ({ ...f, pagina: f.pagina - 1 }))}
                >
                  Anterior
                </Button>
                <span className="text-sm text-panel-texto">
                  Página {datos.pagina + 1} de {datos.totalPaginas}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={filtro.pagina + 1 >= datos.totalPaginas}
                  onClick={() => setFiltro((f) => ({ ...f, pagina: f.pagina + 1 }))}
                >
                  Siguiente
                </Button>
              </nav>
            )}
          </>
        )}
      </div>

      {editando && (
        <CuentaDialog
          rol={rol}
          cuenta={editando === "nueva" ? null : editando}
          onCerrar={() => setEditando(null)}
          onGuardar={guardar}
        />
      )}

      <Dialog open={!!confirmando} onOpenChange={(abierto) => !abierto && !ocupado && setConfirmando(null)}>
        {confirmando && (
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>
                {confirmando.accion === "clave" ? "¿Dar una contraseña nueva?" : "¿Desactivar la cuenta?"}
              </DialogTitle>
              <DialogDescription>
                {confirmando.accion === "clave"
                  ? `La contraseña actual de ${nombreCompleto(confirmando.cuenta)} dejará de servir y se cerrarán sus sesiones.`
                  : `${nombreCompleto(confirmando.cuenta)} no podrá entrar hasta que la actives de nuevo. Sus datos se conservan.`}
              </DialogDescription>
            </DialogHeader>
            {confirmando.accion === "desactivar" && confirmando.cuenta.cursosPendientes > 0 && (
              <p className="text-sm text-amber-200">
                Tiene {confirmando.cuenta.cursosPendientes === 1 ? "1 curso" : `${confirmando.cuenta.cursosPendientes} cursos`}{" "}
                sin terminar. Seguirán a su nombre, pero no podrá registrar asistencia ni notas.
              </p>
            )}
            <div className="flex justify-end gap-3">
              <Button variant="outline" disabled={ocupado} onClick={() => setConfirmando(null)}>
                Cancelar
              </Button>
              <Button
                variant={confirmando.accion === "desactivar" ? "destructive" : "default"}
                disabled={ocupado}
                onClick={() => confirmar(confirmando)}
              >
                {confirmando.accion === "clave" ? "Dar contraseña nueva" : "Desactivar"}
              </Button>
            </div>
          </DialogContent>
        )}
      </Dialog>

      {/* Solo se cierra con su botón (sin la X ni Escape): la contraseña no se puede recuperar después */}
      <Dialog open={!!entrega}>
        {entrega && (
          <DialogContent className="sm:max-w-md [&>button]:hidden">
            <DialogHeader>
              <DialogTitle>Contraseña temporal</DialogTitle>
              <DialogDescription>
                Entrégasela a {nombreCompleto(entrega.cuenta)}. No se vuelve a mostrar; al entrar tendrá que cambiarla.
              </DialogDescription>
            </DialogHeader>
            <dl className="space-y-3">
              <div>
                <dt className="text-sm text-panel-texto">Correo</dt>
                <dd className="text-white break-words">{entrega.cuenta.correo}</dd>
              </div>
              <div>
                <dt className="text-sm text-panel-texto">Contraseña temporal</dt>
                <dd className="font-mono text-xl text-white select-all">{entrega.claveTemporal}</dd>
              </div>
            </dl>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => copiar(entrega.claveTemporal)}>
                <Copy className="w-4 h-4" /> Copiar
              </Button>
              <Button className={cn(GRADIENTE, "text-panel-tinta hover:brightness-110")} onClick={() => setEntrega(null)}>
                Ya la entregué
              </Button>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}

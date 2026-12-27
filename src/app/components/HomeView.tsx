import { useState, type ReactNode } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { cn } from "./ui/utils";
import { LocationSection } from "./LocationSection";
import { NewsSection } from "./NewsSection";
import {
  ESTADO_CURSO_LABEL,
  ESTADO_INSCRIPCION_LABEL,
  horario,
  inscripcionActiva,
  type CursoEvento,
  type Inscripcion,
} from "../models/curso";
import { cuposPorMes, cursoAbierto, cursosDelDia, ocupacion, semanasDelMes } from "../lib/panel";
import { formatDateLong, formatDateShort, todayISO } from "../lib/dates";
import type { NavId, SessionUser } from "../lib/roles";

interface HomeViewProps {
  user: SessionUser;
  cursos: CursoEvento[];
  misInscripciones: Inscripcion[];
  onNavigate: (id: NavId) => void;
  onViewAllNews: () => void;
}

const GRADIENTE = "bg-gradient-to-r from-panel-menta to-panel-cian";

function Tarjeta({ titulo, className, children }: { titulo: string; className?: string; children: ReactNode }) {
  return (
    <section className={cn("bg-panel-tarjeta text-white flex flex-col min-w-0", className)}>
      <h2 className="px-6 py-4 text-lg font-light uppercase tracking-wide">{titulo}</h2>
      <div className={cn("h-0.5", GRADIENTE)} />
      <div className="p-6 flex-1 flex flex-col">{children}</div>
    </section>
  );
}

function BotonPanel({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "mt-auto self-center inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium uppercase text-panel-tinta",
        "hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
        GRADIENTE,
      )}
    >
      {children}
      <ArrowRight className="w-4 h-4" />
    </button>
  );
}

function Calendario({ cursos }: { cursos: CursoEvento[] }) {
  const hoy = todayISO();
  const [mes, setMes] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [dia, setDia] = useState(hoy);
  const mover = (n: number) => setMes((m) => new Date(m.getFullYear(), m.getMonth() + n, 1));
  const delDia = cursosDelDia(cursos, dia);

  return (
    <>
      <div className="flex items-center justify-center gap-4 mb-4">
        <button type="button" aria-label="Mes anterior" onClick={() => mover(-1)} className="p-1 hover:text-panel-menta">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <p className="w-40 text-center font-semibold first-letter:uppercase" aria-live="polite">
          {mes.toLocaleDateString("es-CO", { month: "long", year: "numeric" })}
        </p>
        <button type="button" aria-label="Mes siguiente" onClick={() => mover(1)} className="p-1 hover:text-panel-menta">
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
      <table className="w-full table-fixed text-center text-sm">
        <thead>
          <tr className="text-panel-texto">
            {["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"].map((d) => (
              <th key={d} scope="col" abbr={d} className="py-1 font-normal">
                {d[0]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {semanasDelMes(mes.getFullYear(), mes.getMonth()).map((semana, i) => (
            <tr key={i}>
              {semana.map((d, j) => {
                if (!d) return <td key={j} />;
                const cantidad = cursosDelDia(cursos, d).length;
                return (
                  <td key={j} className="p-0.5">
                    <button
                      type="button"
                      onClick={() => setDia(d)}
                      aria-pressed={d === dia}
                      aria-current={d === hoy ? "date" : undefined}
                      aria-label={`${formatDateLong(d)}${cantidad ? `, ${cantidad} curso${cantidad > 1 ? "s" : ""}` : ""}`}
                      className={cn(
                        "relative w-8 h-8 rounded-full hover:bg-white/15",
                        d === hoy && "ring-1 ring-panel-menta",
                        d === dia && cn(GRADIENTE, "text-panel-tinta font-semibold"),
                      )}
                    >
                      {Number(d.slice(8))}
                      {cantidad > 0 && (
                        <span
                          className={cn(
                            "absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full",
                            d === dia ? "bg-panel-tinta" : "bg-panel-menta",
                          )}
                        />
                      )}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-4 pt-4 border-t border-panel-linea text-sm" aria-live="polite">
        <p className="text-panel-texto mb-1">{formatDateLong(dia)}</p>
        {delDia.length === 0 ? <p>Sin cursos</p> : delDia.map((c) => <p key={c.id}>{c.nombreCurso}</p>)}
      </div>
    </>
  );
}

function Barra({ valor, maximo, className }: { valor: number; maximo: number; className: string }) {
  return (
    <div className="flex items-center gap-2 mt-1.5">
      <div className="flex-1">
        <div className={cn("h-2.5", className)} style={{ width: `${maximo ? (valor / maximo) * 100 : 0}%` }} />
      </div>
      <span className="w-6 text-right text-xs tabular-nums">{valor}</span>
    </div>
  );
}

function Dona({ porcentaje }: { porcentaje: number }) {
  const radio = 52;
  const largo = 2 * Math.PI * radio;
  return (
    <div className="relative w-44 h-44 mx-auto">
      <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90" aria-hidden="true">
        <defs>
          <linearGradient id="panel-dona" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="var(--color-panel-cian)" />
            <stop offset="1" stopColor="var(--color-panel-menta)" />
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r={radio} fill="none" stroke="var(--color-panel-linea)" strokeWidth="12" />
        <circle
          cx="60"
          cy="60"
          r={radio}
          fill="none"
          stroke="url(#panel-dona)"
          strokeWidth="12"
          strokeDasharray={`${(largo * porcentaje) / 100} ${largo}`}
        />
      </svg>
      <p className="absolute inset-0 flex items-center justify-center text-4xl font-light">{porcentaje}%</p>
    </div>
  );
}

export function HomeView({ user, cursos, misInscripciones, onNavigate, onViewAllNews }: HomeViewProps) {
  const activas = misInscripciones.filter(inscripcionActiva);
  const esParticipante = user.role === "participante";

  // Cursos propios de cada rol: en los que está inscrito, los que dicta o todos.
  const propios = esParticipante
    ? cursos.filter((c) => activas.some((i) => i.idCurso === c.id))
    : user.role === "instructor"
      ? cursos.filter((c) => c.idInstructor === user.idInstructor)
      : cursos;
  // El participante ve la ocupación de toda la oferta, para saber dónde hay cupo.
  const oferta = esParticipante ? cursos : propios;

  const porFecha = (a: CursoEvento, b: CursoEvento) => a.fechaInicio.localeCompare(b.fechaInicio);
  const abiertos = oferta.filter(cursoAbierto).sort(porFecha);
  const lista = propios.filter(cursoAbierto).sort(porFecha).slice(0, 4);
  const { cupos, inscritos, porcentaje } = ocupacion(abiertos);
  const libres = abiertos.filter((c) => c.estado === "PROGRAMADO").reduce((s, c) => s + c.aforoDisponible, 0);
  const cupoMayor = Math.max(1, ...abiertos.map((c) => c.cupoMaximo));

  const cifras = esParticipante
    ? [
        { valor: lista.length, texto: "Mis cursos abiertos" },
        { valor: libres, texto: "Cupos disponibles" },
        { valor: activas.filter((i) => i.certificado).length, texto: "Mis certificados" },
      ]
    : [
        { valor: abiertos.length, texto: "Cursos abiertos" },
        { valor: inscritos, texto: "Inscritos en cursos abiertos" },
        { valor: libres, texto: "Cupos por llenar" },
      ];

  const detalle = (c: CursoEvento) => {
    const ins = activas.find((i) => i.idCurso === c.id);
    return esParticipante && ins ? ESTADO_INSCRIPCION_LABEL[ins.estado] : ESTADO_CURSO_LABEL[c.estado];
  };

  const primerNombre = user.nombre.split(" ")[0];

  return (
    <>
      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto text-white">
        <h1 className="text-2xl font-light mb-6">Hola, {primerNombre}</h1>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-6">
          {cifras.map((c, i) => (
            <div
              key={c.texto}
              className={cn(
                "px-4 py-8 text-center",
                i === 1 ? "bg-gradient-to-b from-panel-cian to-panel-menta text-panel-tinta" : "bg-panel-tarjeta",
              )}
            >
              <p className="text-5xl font-semibold tabular-nums">{c.valor}</p>
              <p className="mt-3">{c.texto}</p>
            </div>
          ))}

          <Tarjeta titulo="Calendario">
            <Calendario cursos={propios} />
          </Tarjeta>

          <Tarjeta titulo="Cupos e inscritos" className="md:col-span-2">
            <p className="text-sm text-panel-texto mb-4">
              Cupos ofrecidos y personas inscritas, según el mes en que inicia cada curso.
            </p>
            <div className="flex-1 min-h-72">
              <ResponsiveContainer width="100%" height="100%" minHeight={288}>
                <AreaChart data={cuposPorMes(oferta)} margin={{ top: 8, right: 16, bottom: 0, left: -16 }}>
                  <defs>
                    <linearGradient id="panel-area" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0" stopColor="var(--color-panel-menta)" />
                      <stop offset="1" stopColor="var(--color-panel-cian)" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="var(--color-panel-fondo)" />
                  <XAxis dataKey="mes" stroke="var(--color-panel-texto)" tickLine={false} fontSize={12} />
                  <YAxis stroke="var(--color-panel-texto)" tickLine={false} fontSize={12} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{ background: "var(--color-panel-tinta)", border: "none", color: "#fff" }}
                    itemStyle={{ color: "#fff" }}
                  />
                  <Legend formatter={(t) => <span className="text-sm text-white">{t}</span>} />
                  <Area
                    type="monotone"
                    dataKey="cupos"
                    name="Cupos"
                    stroke="#8fb3c0"
                    fill="#8fb3c0"
                    fillOpacity={0.3}
                    isAnimationActive={false}
                  />
                  <Area
                    type="monotone"
                    dataKey="inscritos"
                    name="Inscritos"
                    stroke="var(--color-panel-menta)"
                    fill="url(#panel-area)"
                    fillOpacity={0.85}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Tarjeta>

          <Tarjeta titulo={esParticipante ? "Mis inscripciones" : "Cursos abiertos"}>
            {lista.length === 0 ? (
              <p className="mb-6 text-panel-texto">
                {esParticipante ? "Todavía no estás inscrito en ningún curso abierto." : "No hay cursos abiertos."}
              </p>
            ) : (
              <ul className="space-y-5 mb-6">
                {lista.map((c) => (
                  <li key={c.id}>
                    <p className="font-medium">{c.nombreCurso}</p>
                    <p className="text-sm text-panel-texto">
                      {formatDateShort(c.fechaInicio)} · {horario(c)} · {c.lugar}
                    </p>
                    <p className="text-sm text-panel-menta">{detalle(c)}</p>
                  </li>
                ))}
              </ul>
            )}
            <BotonPanel onClick={() => onNavigate("eventos")}>Ver cursos</BotonPanel>
          </Tarjeta>

          <Tarjeta titulo="Inscritos por curso">
            <p className="flex gap-4 mb-4 text-xs text-panel-texto">
              <span className="flex items-center gap-1.5"><span className="w-3 h-2.5 bg-[#8fb3c0]" /> Cupos</span>
              <span className="flex items-center gap-1.5"><span className={cn("w-3 h-2.5", GRADIENTE)} /> Inscritos</span>
            </p>
            <ul className="space-y-5">
              {abiertos.slice(0, 5).map((c) => (
                <li key={c.id}>
                  <p className="text-sm font-medium">{c.nombreCurso}</p>
                  <Barra valor={c.cupoMaximo} maximo={cupoMayor} className="bg-[#8fb3c0]" />
                  <Barra valor={c.inscritos} maximo={cupoMayor} className={GRADIENTE} />
                </li>
              ))}
            </ul>
            {abiertos.length === 0 && <p className="text-panel-texto">No hay cursos abiertos.</p>}
          </Tarjeta>

          <Tarjeta titulo="Ocupación">
            <Dona porcentaje={porcentaje} />
            <p className="my-6 text-center text-sm text-panel-texto">
              {inscritos} de {cupos} cupos ocupados en cursos abiertos
            </p>
            <BotonPanel onClick={() => onNavigate(user.role === "administrador" ? "reportes" : "certificados")}>
              {user.role === "administrador" ? "Ver reportes" : "Ver certificados"}
            </BotonPanel>
          </Tarjeta>
        </div>

        <div className="mt-4 lg:mt-6 grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6">
          <Tarjeta titulo="Misión">
            <p className="leading-relaxed">
              En ECM Training Center nos comprometemos a formar profesionales altamente capacitados en seguridad industrial, proporcionando conocimientos técnicos y prácticos que garanticen ambientes de trabajo seguros y productivos. Nuestros programas están diseñados para cumplir con los más altos estándares internacionales de seguridad.
            </p>
          </Tarjeta>
          <Tarjeta titulo="Visión">
            <p className="leading-relaxed">
              Ser reconocidos como el centro de formación líder en seguridad industrial en América Latina para el año 2030, destacándonos por la excelencia académica, innovación en metodologías de enseñanza y el impacto positivo en la reducción de accidentes laborales, contribuyendo al desarrollo de una cultura de prevención y seguridad en todas las industrias.
            </p>
          </Tarjeta>
        </div>
      </div>

      <div className="bg-gray-50 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto pt-1">
          <LocationSection />
          <NewsSection onViewAll={onViewAllNews} />
        </div>
      </div>
    </>
  );
}

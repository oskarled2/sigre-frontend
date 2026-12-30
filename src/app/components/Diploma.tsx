import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import "@fontsource/cinzel/latin-400.css";
import "@fontsource/cinzel/latin-700.css";
import "@fontsource/great-vibes/latin-400.css";
import "@fontsource/montserrat/latin-400.css";
import "@fontsource/montserrat/latin-700.css";
import logoECM from "figma:asset/7c493e705c8937b276f08841602854180eaa99e0.png";
import fondoECM from "../../assets/diploma-ecm.jpg";
import { encabezado, horasEnLetras, nombrePropio, tamanoQueCabe, type DatosDiploma } from "../models/diploma";
import { formatDateLong } from "../lib/dates";

/** Hoja A4 horizontal a 96 puntos por pulgada. */
export const ANCHO = 1123;
export const ALTO = 794;

const SERIF = '"DejaVu Serif", Georgia, serif';
const SANS = '"DejaVu Sans", Verdana, sans-serif';
const VERDE = "#2e7d32";
const DORADO = "#b98a2f";

interface DiplomaProps {
  datos: DatosDiploma;
  /** Aviso cruzado sobre la hoja, por ejemplo "BORRADOR · SIN VALIDEZ". */
  aviso?: string;
}

/** Diploma a tamaño real. Los estilos van en línea porque también se captura para el PDF. */
export function Diploma({ datos, aviso }: DiplomaProps) {
  return (
    <div
      style={{ position: "relative", width: ANCHO, height: ALTO, background: "#fff", color: "#000", overflow: "hidden" }}
    >
      {datos.diseno === "AZUL" ? <DisenoAzul d={datos} /> : <DisenoECM d={datos} />}
      {aviso && (
        <div
          style={{
            position: "absolute",
            left: 0,
            top: ALTO / 2 - 40,
            width: ANCHO,
            textAlign: "center",
            transform: "rotate(-24deg)",
            font: `700 58px/80px ${SANS}`,
            color: "rgba(190, 30, 30, 0.2)",
            whiteSpace: "nowrap",
          }}
        >
          {aviso}
        </div>
      )}
    </div>
  );
}

/** Diploma reducido al ancho disponible. */
export function VistaDiploma(props: DiplomaProps) {
  const caja = useRef<HTMLDivElement>(null);
  const [escala, setEscala] = useState(0);

  useEffect(() => {
    const observador = new ResizeObserver(([e]) => setEscala(e.contentRect.width / ANCHO));
    observador.observe(caja.current!);
    return () => observador.disconnect();
  }, []);

  return (
    <div ref={caja} className="w-full overflow-hidden rounded shadow-2xl" style={{ aspectRatio: `${ANCHO} / ${ALTO}` }}>
      <div style={{ width: ANCHO, height: ALTO, transform: `scale(${escala})`, transformOrigin: "0 0" }}>
        <Diploma {...props} />
      </div>
    </div>
  );
}

/** Línea de texto con su centro vertical en `y`. Sin `x` ni `ancho` ocupa toda la hoja. */
function Linea({
  y,
  tam,
  x = 0,
  ancho = ANCHO,
  alinear = "center",
  estilo,
  children,
}: {
  y: number;
  tam: number;
  x?: number;
  ancho?: number;
  alinear?: CSSProperties["textAlign"];
  estilo?: CSSProperties;
  children: ReactNode;
}) {
  const alto = Math.ceil(tam * 1.4);
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y - alto / 2,
        width: ancho,
        fontSize: tam,
        lineHeight: `${alto}px`,
        textAlign: alinear,
        whiteSpace: "nowrap",
        ...estilo,
      }}
    >
      {children}
    </div>
  );
}

function Raya({ x, y, ancho, estilo = "solid", color = VERDE }: { x: number; y: number; ancho: number; estilo?: string; color?: string }) {
  return <div style={{ position: "absolute", left: x, top: y, width: ancho, borderTop: `1.5px ${estilo} ${color}` }} />;
}

const documento = (d: DatosDiploma) => [d.tipoDocumento, d.numeroDocumento].filter(Boolean).join(" ");

const empresa = (d: DatosDiploma) =>
  [
    ["EMPRESA", d.empresa],
    ["REP. LEGAL", d.representanteEmpresa],
    ["NIT", d.nitEmpresa],
    ["ARL", d.arl?.replace(/^ARL\s+/i, "")],
  ].filter((f): f is [string, string] => Boolean(f[1]));

/** Líneas con datos de E.C.M.; las que faltan no dejan espacio. */
const legales = ({ institucion: i }: DatosDiploma) => [i.licencia, i.aprobacion, i.certificacion].filter(Boolean);

const contacto = ({ institucion: i }: DatosDiploma) =>
  [
    i.correo && `Para verificación de esta certificación a través del correo: ${i.correo}`,
    i.direccion && `Ubicación: ${i.direccion}`,
    i.web && `Página web: ${i.web}`,
    i.telefono,
  ].filter(Boolean);

/** Formato que E.C.M. usa hoy. */
function DisenoECM({ d }: { d: DatosDiploma }) {
  const i = d.institucion;
  const curso = d.nombreCurso.toUpperCase();
  const nombre = d.nombreParticipante.toUpperCase();
  const serif: CSSProperties = { fontFamily: SERIF, fontWeight: 700 };
  const sans: CSSProperties = { fontFamily: SANS };
  const verde: CSSProperties = { ...sans, fontWeight: 700, color: VERDE };
  const fecha: CSSProperties = { display: "inline-block", background: VERDE, color: "#fff", padding: "0 8px", margin: "0 6px" };

  return (
    <>
      <img src={fondoECM} alt="" style={{ position: "absolute", left: 0, top: 0, width: ANCHO, height: ALTO, maxWidth: "none" }} />
      <img src={logoECM} alt="" style={{ position: "absolute", left: 967, top: 30, width: 100, height: 100, maxWidth: "none" }} />

      {d.numero && (
        <Linea y={43} tam={15} x={215} ancho={500} alinear="left" estilo={{ ...sans, fontWeight: 700 }}>
          Reg. No. {d.numero}
        </Linea>
      )}
      <Linea y={80} tam={tamanoQueCabe(i.nombre, 34, 740, 0.76)} estilo={{ ...serif, color: VERDE }}>{i.nombre}</Linea>
      {i.nit && <Linea y={114} tam={19} estilo={verde}>NIT {i.nit}</Linea>}
      <Linea y={145} tam={15} estilo={verde}>{encabezado(d.programa)}</Linea>
      {legales(d).map((t, n) => (
        <Linea key={t} y={169 + n * 20} tam={15.5} estilo={sans}>{t}</Linea>
      ))}

      <Raya x={382} y={250} ancho={70} />
      <Linea y={251} tam={21} estilo={serif}>CERTIFICA A:</Linea>
      <Raya x={671} y={250} ancho={70} />

      <Linea y={304} tam={tamanoQueCabe(nombre, 27, 900, 0.78)} estilo={serif}>{nombre || "NOMBRE DEL PARTICIPANTE"}</Linea>
      {d.numeroDocumento && (
        <Linea y={340} tam={20} estilo={serif}>
          Identificado con <span style={{ ...sans, fontSize: 16 }}>{documento(d)}</span>
        </Linea>
      )}
      <Linea y={367} tam={17} estilo={{ ...sans, fontWeight: 700, color: "#55555f" }}>
        Por haber participado y aprobado en el curso:
      </Linea>
      <Linea y={403} tam={tamanoQueCabe(curso, 27, 900, 0.8)} estilo={serif}>{curso || "NOMBRE DEL CURSO"}</Linea>
      <Raya x={168} y={434} ancho={787} />
      <Linea y={458} tam={16} estilo={{ ...sans, fontWeight: 700 }}>
        Con una duración de {horasEnLetras(d.duracionHoras)}.{d.resolucion && ` Según ${d.resolucion}`}
      </Linea>
      <Raya x={133} y={485} ancho={857} estilo="dotted" />
      <Linea y={513} tam={16.5} estilo={sans}>
        Desarrollado en la ciudad de {i.ciudad.toUpperCase()} desde el <span style={fecha}>{d.fechaInicio}</span> hasta el{" "}
        <span style={fecha}>{d.fechaFin}</span>
      </Linea>
      <Linea y={546} tam={15} estilo={sans}>Expedido en {i.ciudad}</Linea>
      <Linea y={566} tam={13} estilo={sans}>{d.fechaExpedicion}</Linea>

      <Firma x={80} y={606} nombre={i.representante} cargo="Representante legal" licencia={i.licenciaRepresentante} />
      <Firma x={757} y={606} nombre={d.entrenador} cargo="Entrenador" licencia={d.licenciaEntrenador} />

      {empresa(d).map(([etiqueta, valor], n) => {
        // Un nombre largo pasa a dos renglones en lugar de quedar ilegible
        const tam = tamanoQueCabe(valor, 11, 268, 0.82);
        const enDos = tam < 8.5;
        const y = 610 + n * 24;
        return (
          <div key={etiqueta}>
            <Linea y={y} tam={11} x={385} ancho={85} alinear="left" estilo={{ ...sans, fontWeight: 700 }}>{etiqueta}:</Linea>
            <Linea
              y={enDos ? y - 5 : y}
              tam={enDos ? tamanoQueCabe(valor, 8.5, 480, 0.82) : tam}
              x={470}
              ancho={272}
              alinear="left"
              estilo={{ ...sans, fontWeight: 700, ...(enDos && { whiteSpace: "normal", lineHeight: "11px" }) }}
            >
              {valor}
            </Linea>
          </div>
        );
      })}
      {contacto(d).map((t, n) => (
        <Linea key={t} y={712 + n * 14} tam={11} estilo={sans}>{t}</Linea>
      ))}
    </>
  );
}

/** Espacio para firmar a mano: E.C.M. todavía no entrega las firmas digitales. */
function Firma({ x, y, nombre, cargo, licencia }: { x: number; y: number; nombre?: string | null; cargo: string; licencia?: string | null }) {
  const texto = (nombre ?? "").toUpperCase();
  const comun = { x, ancho: 286 };
  return (
    <>
      <Raya x={x} y={y} ancho={286} />
      <Linea {...comun} y={y + 16} tam={tamanoQueCabe(texto, 14, 280, 0.78)} estilo={{ fontFamily: SANS, fontWeight: 700, color: VERDE }}>
        {texto}
      </Linea>
      <Linea {...comun} y={y + 40} tam={13.5} estilo={{ fontFamily: SANS }}>{cargo}</Linea>
      {licencia && <Linea {...comun} y={y + 60} tam={13} estilo={{ fontFamily: SANS }}>{licencia}</Linea>}
    </>
  );
}

/** Esquina superior izquierda del diseño azul; la inferior derecha es la misma, girada. */
function Esquina() {
  return (
    <>
      <polygon points="0,0 190,0 0,190" fill="url(#diploma-azul)" />
      <polygon points="121,0 168,0 96,78 48,78" fill="url(#diploma-oro)" />
      {[0, 10, 20].map((n) => (
        <polygon key={n} points={`${36 - n},${83 + n} ${83 - n},${83 + n} ${78 - n},${88 + n} ${31 - n},${88 + n}`} fill="url(#diploma-oro)" />
      ))}
    </>
  );
}

/** Diseño azul y dorado con la información completa de E.C.M. */
function DisenoAzul({ d }: { d: DatosDiploma }) {
  const i = d.institucion;
  const sans: CSSProperties = { fontFamily: "Montserrat, sans-serif" };
  const titulo: CSSProperties = { fontFamily: "Cinzel, serif" };
  const nombre = nombrePropio(d.nombreParticipante);
  const negrita = { ...sans, fontWeight: 700 };

  return (
    <>
      <svg width={ANCHO} height={ALTO} viewBox="0 0 700 495" preserveAspectRatio="none" style={{ position: "absolute", left: 0, top: 0 }}>
        <defs>
          <linearGradient id="diploma-azul" x1="0" y1="0" x2="0.3" y2="1">
            <stop offset="0" stopColor="#016a80" />
            <stop offset="0.6" stopColor="#012a49" />
            <stop offset="1" stopColor="#01243f" />
          </linearGradient>
          <linearGradient id="diploma-oro" x1="1" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#c08a2c" />
            <stop offset="0.45" stopColor="#f8dc6a" />
            <stop offset="1" stopColor="#c08a2c" />
          </linearGradient>
        </defs>
        <Esquina />
        <g transform="rotate(180 350 247.5)">
          <Esquina />
        </g>
        <rect x="0.5" y="0.5" width="699" height="494" fill="none" stroke="#c9a050" strokeWidth="0.8" />
        <rect x="10" y="10" width="680" height="475" fill="none" stroke="#c9a050" strokeWidth="1.2" />
      </svg>

      <Linea y={72} tam={50} estilo={{ ...titulo, letterSpacing: 5 }}>CERTIFICADO</Linea>
      <Linea y={114} tam={tamanoQueCabe(i.nombre, 19, 620, 0.85)} estilo={{ ...negrita, letterSpacing: 2 }}>{i.nombre}</Linea>
      {i.nit && <Linea y={137} tam={14} estilo={negrita}>NIT {i.nit}</Linea>}
      <Linea y={158} tam={12.5} estilo={{ ...negrita, color: DORADO }}>{encabezado(d.programa)}</Linea>
      {legales(d).map((t, n) => (
        <Linea key={t} y={178 + n * 16} tam={12} estilo={{ ...sans, color: "#444" }}>{t}</Linea>
      ))}
      <Raya x={410} y={228} ancho={303} color="#333" />
      <Linea y={248} tam={15} estilo={{ ...negrita, letterSpacing: 5 }}>CERTIFICA A</Linea>

      <Linea y={302} tam={tamanoQueCabe(nombre, 62, 860, 0.42)} estilo={{ fontFamily: '"Great Vibes", cursive', color: DORADO }}>
        {nombre || "Nombre del participante"}
      </Linea>
      {d.numeroDocumento && <Linea y={350} tam={15} estilo={sans}>Identificado con {documento(d)}</Linea>}
      <Linea y={375} tam={14} estilo={{ ...sans, color: "#666" }}>Por haber participado y aprobado en el curso</Linea>
      <Linea y={408} tam={tamanoQueCabe(d.nombreCurso, 26, 900, 0.8)} estilo={{ ...titulo, fontWeight: 700 }}>
        {d.nombreCurso.toUpperCase() || "NOMBRE DEL CURSO"}
      </Linea>
      <Linea y={440} tam={14} estilo={sans}>
        Con una duración de {horasEnLetras(d.duracionHoras)}.{d.resolucion && ` Según ${d.resolucion}`}
      </Linea>
      <Linea y={462} tam={14} estilo={sans}>
        Desarrollado en la ciudad de {i.ciudad} del {formatDateLong(d.fechaInicio)} al {formatDateLong(d.fechaFin)}
      </Linea>
      <Linea y={484} tam={13} estilo={{ ...sans, color: "#444" }}>
        Expedido en {i.ciudad} el {formatDateLong(d.fechaExpedicion)}
      </Linea>

      <Sello />
      {[
        { x: 150, nombre: i.representante, cargo: "Representante legal", licencia: i.licenciaRepresentante },
        { x: 713, nombre: d.entrenador, cargo: "Entrenador", licencia: d.licenciaEntrenador },
      ].map((f) => (
        <div key={f.cargo}>
          <Raya x={f.x} y={585} ancho={260} color="#222" />
          <Linea x={f.x} ancho={260} y={600} tam={tamanoQueCabe(f.nombre ?? "", 13, 255, 0.8)} estilo={negrita}>
            {(f.nombre ?? "").toUpperCase()}
          </Linea>
          <Linea x={f.x} ancho={260} y={618} tam={11.5} estilo={sans}>{f.cargo}</Linea>
          {f.licencia && <Linea x={f.x} ancho={260} y={634} tam={11} estilo={sans}>{f.licencia}</Linea>}
        </div>
      ))}

      {[["EMPRESA", "NIT"], ["REP. LEGAL", "ARL"]].map((campos) => empresa(d).filter(([e]) => campos.includes(e))).map((datos, renglon) => (
        <Linea key={renglon} y={654 + renglon * 15} tam={tamanoQueCabe(datos.flat().join("    "), 11.5, 730, 0.72)} estilo={sans}>
          {datos.map(([etiqueta, valor], n) => (
            <span key={etiqueta}>
              {n > 0 && "  ·  "}
              <b>{etiqueta}:</b> {valor}
            </span>
          ))}
        </Linea>
      ))}
      {d.numero && <Linea y={687} tam={13} estilo={negrita}>Reg. No. {d.numero}</Linea>}
      {contacto(d).map((t, n) => (
        <Linea key={t} y={704 + n * 13} tam={10} estilo={{ ...sans, color: "#555" }}>{t}</Linea>
      ))}
    </>
  );
}

/** Sello dorado con el logo de E.C.M. */
function Sello() {
  const puntas = Array.from({ length: 48 }, (_, n) => {
    const angulo = (n * Math.PI) / 24;
    const radio = n % 2 ? 70 : 74;
    return `${(75 + radio * Math.cos(angulo)).toFixed(1)},${(75 + radio * Math.sin(angulo)).toFixed(1)}`;
  }).join(" ");
  return (
    <>
      <svg width={140} height={140} viewBox="0 0 150 150" style={{ position: "absolute", left: (ANCHO - 140) / 2, top: 502 }}>
        <defs>
          <linearGradient id="diploma-sello" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f8dc6a" />
            <stop offset="0.5" stopColor="#c08a2c" />
            <stop offset="1" stopColor="#f3cf5b" />
          </linearGradient>
        </defs>
        <polygon points={puntas} fill="url(#diploma-sello)" />
        <circle cx="75" cy="75" r="59" fill="#fff" stroke="#a87420" strokeWidth="1.5" />
      </svg>
      <img src={logoECM} alt="" style={{ position: "absolute", left: (ANCHO - 104) / 2, top: 520, width: 104, height: 104, maxWidth: "none" }} />
    </>
  );
}

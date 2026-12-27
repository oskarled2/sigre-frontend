import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import Draggable from "react-draggable";
import { Resizable } from "re-resizable";
import { Award, Maximize2, Minimize2, X } from "lucide-react";
import { Button } from "./ui/button";
import { cn } from "./ui/utils";
import { limitesArrastre, ventanaCentrada, ventanaMaximizada, type Ventana } from "../lib/ventana";

interface VentanaCertificadoProps {
  titulo: string;
  descripcion: string;
  /** Clases de color de la barra de título. */
  colorBarra: string;
  onClose: () => void;
  children: ReactNode;
}

const pantalla = () => ({ width: window.innerWidth, height: window.innerHeight });

/** Ventana de certificados: abre centrada, se mueve desde la barra de título y se redimensiona por los bordes. */
export function VentanaCertificado({ titulo, descripcion, colorBarra, onClose, children }: VentanaCertificadoProps) {
  const [ventana, setVentana] = useState<Ventana>(() => ventanaCentrada(pantalla()));
  const [maximizada, setMaximizada] = useState(false);
  const nodoRef = useRef<HTMLDivElement>(null);
  const alRedimensionar = useRef(ventana);

  // Si cambia el tamaño del navegador, la ventana vuelve a quedar a la vista.
  useEffect(() => {
    const ajustar = () => setVentana(maximizada ? ventanaMaximizada(pantalla()) : ventanaCentrada(pantalla()));
    window.addEventListener("resize", ajustar);
    return () => window.removeEventListener("resize", ajustar);
  }, [maximizada]);

  const alternarMaximizada = () => {
    setVentana(maximizada ? ventanaCentrada(pantalla()) : ventanaMaximizada(pantalla()));
    setMaximizada(!maximizada);
  };

  const { width: anchoPantalla, height: altoPantalla } = pantalla();

  return createPortal(
    <>
      <div className="fixed inset-0 bg-black/50 z-50" onClick={onClose} />

      {/* La posición va en Draggable: él controla "transform", así que no se puede centrar con translate(-50%, -50%). */}
      <Draggable
        handle=".drag-handle"
        cancel="button"
        nodeRef={nodoRef}
        position={{ x: ventana.x, y: ventana.y }}
        bounds={limitesArrastre(ventana, pantalla())}
        disabled={maximizada}
        onDrag={(_, { x, y }) => setVentana((v) => ({ ...v, x, y }))}
      >
        <div ref={nodoRef} role="dialog" aria-modal="true" aria-label={titulo} className="fixed left-0 top-0 z-50">
          <Resizable
            size={{ width: ventana.width, height: ventana.height }}
            onResizeStart={() => {
              alRedimensionar.current = ventana;
            }}
            onResize={(_, direccion, __, delta) => {
              const inicio = alRedimensionar.current;
              const lado = direccion.toLowerCase();
              setVentana({
                width: inicio.width + delta.width,
                height: inicio.height + delta.height,
                x: lado.includes("left") ? inicio.x - delta.width : inicio.x,
                y: lado.includes("top") ? inicio.y - delta.height : inicio.y,
              });
            }}
            minWidth={Math.min(900, anchoPantalla - 40)}
            minHeight={Math.min(500, altoPantalla - 40)}
            maxWidth={anchoPantalla - 40}
            maxHeight={altoPantalla - 40}
            enable={maximizada ? false : undefined}
            className="bg-panel-tarjeta rounded-lg shadow-2xl overflow-hidden flex flex-col"
          >
            <div
              className={cn(
                "drag-handle bg-gradient-to-r px-6 py-4 flex items-center justify-between select-none touch-none",
                !maximizada && "cursor-move",
                colorBarra,
              )}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-lg flex items-center justify-center">
                  <Award className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="text-white font-bold">{titulo}</h2>
                  <p className="text-white/80 text-sm">{descripcion}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={alternarMaximizada}
                  aria-label={maximizada ? "Restaurar tamaño" : "Maximizar"}
                  className="text-white hover:bg-white/20 h-8 w-8 p-0"
                >
                  {maximizada ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={onClose}
                  aria-label="Cerrar"
                  className="text-white hover:bg-white/20 h-8 w-8 p-0"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>
            {children}
          </Resizable>
        </div>
      </Draggable>
    </>,
    document.body,
  );
}

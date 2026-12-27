export interface Tamano {
  width: number;
  height: number;
}

export interface Ventana extends Tamano {
  x: number;
  y: number;
}

const MARGEN = 20;
/** Parte de la barra de título que siempre queda visible para poder volver a agarrar la ventana. */
const VISIBLE = { ancho: 160, alto: 72 };

export function ventanaMaximizada(pantalla: Tamano): Ventana {
  return {
    x: MARGEN,
    y: MARGEN,
    width: pantalla.width - MARGEN * 2,
    height: pantalla.height - MARGEN * 2,
  };
}

export function ventanaCentrada(pantalla: Tamano): Ventana {
  const maxima = ventanaMaximizada(pantalla);
  const width = Math.min(1400, maxima.width);
  const height = Math.min(850, maxima.height);
  return {
    width,
    height,
    x: Math.round((pantalla.width - width) / 2),
    y: Math.round((pantalla.height - height) / 2),
  };
}

export function limitesArrastre(ventana: Tamano, pantalla: Tamano) {
  return {
    left: VISIBLE.ancho - ventana.width,
    right: pantalla.width - VISIBLE.ancho,
    top: 0,
    bottom: pantalla.height - VISIBLE.alto,
  };
}

import type { TextoAutorizacion } from "../models/ficha";

/** Con backend, el texto viene de GET /api/publico/autorizacion-datos. */
export const autorizacionDatosDemo: TextoAutorizacion = {
  version: "demo",
  texto:
    "Autorizo a E.C.M. TRAINING CENTER HSEQ S.A.S. a usar los datos de este formulario para revisar mi solicitud, " +
    "inscribirme en la formación, expedir mis certificados y hacer los reportes que exige la ley. Tengo permiso para " +
    "dar los datos de mi contacto de emergencia. Puedo consultar, corregir o pedir que se eliminen mis datos " +
    "comunicándome con E.C.M. (Ley 1581 de 2012).",
};

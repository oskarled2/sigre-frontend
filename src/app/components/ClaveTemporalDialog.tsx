import { Copy } from "lucide-react";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog";
import { cn } from "./ui/utils";
import { copiar } from "../lib/copiar";
import { GRADIENTE } from "../lib/panel";
import { nombreCompleto } from "../models/cuenta";
import type { CuentaConClave } from "../services/cuentasService";

/** Solo se cierra con su botón (sin la X ni Escape): la contraseña no se puede recuperar después. */
export function ClaveTemporalDialog({ entrega, onCerrar }: { entrega: CuentaConClave; onCerrar: () => void }) {
  return (
    <Dialog open>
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
          <Button variant="outline" onClick={() => copiar(entrega.claveTemporal, "Contraseña copiada")}>
            <Copy className="w-4 h-4" /> Copiar
          </Button>
          <Button className={cn(GRADIENTE, "text-panel-tinta hover:brightness-110")} onClick={onCerrar}>
            Ya la entregué
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

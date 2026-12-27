import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { User, Mail, Phone, Building2, Briefcase, Calendar, FileText, Award, MapPin, IdCard } from "lucide-react";
import { parseISODate } from "../lib/dates";

interface ParticipantPreviewDialogProps {
  participant: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ParticipantPreviewDialog({ participant, open, onOpenChange }: ParticipantPreviewDialogProps) {
  if (!participant) return null;

  const formatDate = (dateString: string) => {
    if (!dateString) return "---";
    const date = parseISODate(dateString) ?? new Date(dateString);
    return date.toLocaleDateString('es-CO', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  const getEstadoColor = (estado: string) => {
    switch (estado) {
      case 'Activo':
        return 'bg-green-400/20 text-green-200';
      case 'Inactivo':
        return 'bg-white/10 text-white';
      case 'Egresado':
        return 'bg-blue-400/20 text-blue-200';
      case 'Suspendido':
        return 'bg-red-400/20 text-red-200';
      default:
        return 'bg-yellow-400/20 text-yellow-200';
    }
  };

  const getModalidadColor = (modalidad: string) => {
    switch (modalidad) {
      case 'presencial':
        return 'bg-blue-400/20 text-blue-200';
      case 'virtual':
        return 'bg-green-400/20 text-green-200';
      case 'hibrido':
        return 'bg-purple-400/20 text-purple-200';
      default:
        return 'bg-white/10 text-white';
    }
  };

  const getNivelColor = (nivel: string) => {
    switch (nivel) {
      case 'avanzado':
        return 'bg-purple-400/20 text-purple-200';
      case 'intermedio':
        return 'bg-blue-400/20 text-blue-200';
      case 'basico':
        return 'bg-green-400/20 text-green-200';
      default:
        return 'bg-white/10 text-white';
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-panel-cian to-panel-menta rounded-lg flex items-center justify-center">
              <User className="w-5 h-5 text-panel-tinta" />
            </div>
            Vista Previa del Participante
          </DialogTitle>
          <DialogDescription>
            Información completa del participante registrado en el sistema
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-6 pb-6">
          {/* Header Section */}
          <div className="bg-white/5 border border-panel-menta/50 rounded-lg p-6 mb-6">
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <h2 className="text-2xl font-bold text-white mb-2">
                  {participant.nombre || `${participant.nombres} ${participant.apellidos}` || "Sin nombre"}
                </h2>
                <div className="flex items-center gap-2 text-panel-texto mb-2">
                  <IdCard className="w-4 h-4" />
                  <span>{participant.tipoDocumento || "CC"} {participant.documento || participant.numeroDocumento || "---"}</span>
                </div>
              </div>
              <Badge className={getEstadoColor(participant.estado)}>
                {participant.estado || "Activo"}
              </Badge>
            </div>
          </div>

          {/* Info Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            {/* Información Personal */}
            <div className="bg-panel-tarjeta border border-panel-linea rounded-lg p-5">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-blue-400/20 rounded-lg flex items-center justify-center">
                  <User className="w-4 h-4 text-blue-300" />
                </div>
                <h3 className="font-semibold text-white">Información Personal</h3>
              </div>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-panel-texto">Nombres:</span>
                  <span className="text-sm font-medium text-white">
                    {participant.nombres || "---"}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-panel-texto">Apellidos:</span>
                  <span className="text-sm font-medium text-white">
                    {participant.apellidos || "---"}
                  </span>
                </div>
                {participant.fechaNacimiento && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-panel-texto">Fecha de nacimiento:</span>
                    <span className="text-sm font-medium text-white">
                      {formatDate(participant.fechaNacimiento)}
                    </span>
                  </div>
                )}
                {participant.genero && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-panel-texto">Género:</span>
                    <span className="text-sm font-medium text-white">
                      {participant.genero}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Información de Contacto */}
            <div className="bg-panel-tarjeta border border-panel-linea rounded-lg p-5">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-green-400/20 rounded-lg flex items-center justify-center">
                  <Mail className="w-4 h-4 text-green-300" />
                </div>
                <h3 className="font-semibold text-white">Información de Contacto</h3>
              </div>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-panel-texto">Email:</span>
                  <span className="text-sm font-medium text-white">
                    {participant.email || "---"}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-panel-texto">Teléfono:</span>
                  <span className="text-sm font-medium text-white">
                    {participant.telefono || "---"}
                  </span>
                </div>
                {participant.direccion && (
                  <div className="flex justify-between items-start">
                    <span className="text-sm text-panel-texto">Dirección:</span>
                    <span className="text-sm font-medium text-white text-right max-w-[60%]">
                      {participant.direccion}
                    </span>
                  </div>
                )}
                {(participant.ciudad || participant.departamento) && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-panel-texto">Ubicación:</span>
                    <span className="text-sm font-medium text-white">
                      {participant.ciudad && participant.departamento 
                        ? `${participant.ciudad}, ${participant.departamento}`
                        : participant.ciudad || participant.departamento || "---"}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Información Laboral */}
            <div className="bg-panel-tarjeta border border-panel-linea rounded-lg p-5">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-purple-400/20 rounded-lg flex items-center justify-center">
                  <Building2 className="w-4 h-4 text-purple-300" />
                </div>
                <h3 className="font-semibold text-white">Información Laboral</h3>
              </div>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-panel-texto">Empresa:</span>
                  <span className="text-sm font-medium text-white">
                    {participant.empresa || "---"}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-panel-texto">Cargo:</span>
                  <span className="text-sm font-medium text-white">
                    {participant.cargo || "---"}
                  </span>
                </div>
                {participant.areaLaboral && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-panel-texto">Área laboral:</span>
                    <span className="text-sm font-medium text-white">
                      {participant.areaLaboral}
                    </span>
                  </div>
                )}
                {participant.experienciaAnios && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-panel-texto">Experiencia:</span>
                    <span className="text-sm font-medium text-white">
                      {participant.experienciaAnios} años
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Información del Curso */}
            <div className="bg-panel-tarjeta border border-panel-linea rounded-lg p-5">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-panel-menta/15 rounded-lg flex items-center justify-center">
                  <Award className="w-4 h-4 text-panel-menta" />
                </div>
                <h3 className="font-semibold text-white">Información del Curso</h3>
              </div>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-panel-texto">Curso inscrito:</span>
                  <span className="text-sm font-medium text-white">
                    {participant.curso || participant.cursoSeleccionado || "---"}
                  </span>
                </div>
                {participant.modalidad && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-panel-texto">Modalidad:</span>
                    <Badge className={getModalidadColor(participant.modalidad)}>
                      {participant.modalidad.charAt(0).toUpperCase() + participant.modalidad.slice(1)}
                    </Badge>
                  </div>
                )}
                {participant.nivelConocimiento && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-panel-texto">Nivel:</span>
                    <Badge className={getNivelColor(participant.nivelConocimiento)}>
                      {participant.nivelConocimiento.charAt(0).toUpperCase() + participant.nivelConocimiento.slice(1)}
                    </Badge>
                  </div>
                )}
                {participant.fechaRegistro && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-panel-texto">Fecha de registro:</span>
                    <span className="text-sm font-medium text-white">
                      {participant.fechaRegistro}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Información Adicional */}
          {participant.id && (
            <div className="bg-white/5 border border-panel-linea rounded-lg p-5">
              <h3 className="font-semibold text-white mb-3">Información del Sistema</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                <div>
                  <span className="text-panel-texto">ID del participante:</span>
                  <p className="font-medium text-white">#{participant.id}</p>
                </div>
                <div>
                  <span className="text-panel-texto">Estado:</span>
                  <p className="font-medium text-white">{participant.estado || "Activo"}</p>
                </div>
                {participant.fechaRegistro && (
                  <div>
                    <span className="text-panel-texto">Registrado:</span>
                    <p className="font-medium text-white">{participant.fechaRegistro}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex justify-end gap-3 px-6 py-4 border-t bg-white/5">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cerrar
          </Button>
          <Button className="bg-gradient-to-r from-panel-menta to-panel-cian text-panel-tinta hover:brightness-110">
            Editar Participante
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

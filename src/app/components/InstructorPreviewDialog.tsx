import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { User, Mail, Phone, GraduationCap, Award, Briefcase, Calendar, FileText } from "lucide-react";
import { parseISODate } from "../lib/dates";

interface InstructorPreviewDialogProps {
  instructor: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenCertifications?: (instructor: any) => void;
}

export function InstructorPreviewDialog({ instructor, open, onOpenChange, onOpenCertifications }: InstructorPreviewDialogProps) {
  if (!instructor) return null;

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
      case 'Vacaciones':
        return 'bg-blue-400/20 text-blue-200';
      case 'Licencia':
        return 'bg-yellow-400/20 text-yellow-200';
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
              <GraduationCap className="w-5 h-5 text-panel-tinta" />
            </div>
            Vista Previa del Instructor
          </DialogTitle>
          <DialogDescription>
            Información completa del instructor y su perfil profesional
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-6 pb-6">
          {/* Header Section */}
          <div className="bg-white/5 border border-panel-menta/50 rounded-lg p-6 mb-6">
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <h2 className="text-2xl font-bold text-white mb-2">
                  {instructor.nombre || `${instructor.nombres} ${instructor.apellidos}` || "Sin nombre"}
                </h2>
                <div className="flex flex-wrap gap-2 mb-2">
                  <Badge className="bg-panel-menta/15 text-panel-menta">
                    {instructor.titulo || "Instructor"}
                  </Badge>
                  {instructor.especialidad && (
                    <Badge className="bg-blue-400/20 text-blue-200">
                      {instructor.especialidad}
                    </Badge>
                  )}
                </div>
                <p className="text-panel-texto">
                  {instructor.documento || instructor.numeroDocumento || "---"}
                </p>
              </div>
              <Badge className={getEstadoColor(instructor.estado)}>
                {instructor.estado || "Activo"}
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
                  <span className="text-sm text-panel-texto">Documento:</span>
                  <span className="text-sm font-medium text-white">
                    {instructor.tipoDocumento || "CC"} {instructor.documento || instructor.numeroDocumento || "---"}
                  </span>
                </div>
                {instructor.fechaNacimiento && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-panel-texto">Fecha de nacimiento:</span>
                    <span className="text-sm font-medium text-white">
                      {formatDate(instructor.fechaNacimiento)}
                    </span>
                  </div>
                )}
                {instructor.genero && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-panel-texto">Género:</span>
                    <span className="text-sm font-medium text-white">
                      {instructor.genero}
                    </span>
                  </div>
                )}
                {(instructor.ciudad || instructor.departamento) && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-panel-texto">Ubicación:</span>
                    <span className="text-sm font-medium text-white">
                      {instructor.ciudad && instructor.departamento 
                        ? `${instructor.ciudad}, ${instructor.departamento}`
                        : instructor.ciudad || instructor.departamento || "---"}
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
                    {instructor.email || "---"}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-panel-texto">Teléfono:</span>
                  <span className="text-sm font-medium text-white">
                    {instructor.telefono || "---"}
                  </span>
                </div>
                {instructor.direccion && (
                  <div className="flex justify-between items-start">
                    <span className="text-sm text-panel-texto">Dirección:</span>
                    <span className="text-sm font-medium text-white text-right max-w-[60%]">
                      {instructor.direccion}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Información Académica */}
            <div className="bg-panel-tarjeta border border-panel-linea rounded-lg p-5">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-purple-400/20 rounded-lg flex items-center justify-center">
                  <GraduationCap className="w-4 h-4 text-purple-300" />
                </div>
                <h3 className="font-semibold text-white">Formación Académica</h3>
              </div>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-panel-texto">Título:</span>
                  <span className="text-sm font-medium text-white">
                    {instructor.titulo || "---"}
                  </span>
                </div>
                {instructor.nivelEducativo && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-panel-texto">Nivel:</span>
                    <span className="text-sm font-medium text-white">
                      {instructor.nivelEducativo}
                    </span>
                  </div>
                )}
                {instructor.universidadEgreso && (
                  <div className="flex justify-between items-start">
                    <span className="text-sm text-panel-texto">Universidad:</span>
                    <span className="text-sm font-medium text-white text-right max-w-[60%]">
                      {instructor.universidadEgreso}
                    </span>
                  </div>
                )}
                {instructor.anioGraduacion && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-panel-texto">Año de graduación:</span>
                    <span className="text-sm font-medium text-white">
                      {instructor.anioGraduacion}
                    </span>
                  </div>
                )}
                {instructor.registroProfesional && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-panel-texto">Registro:</span>
                    <span className="text-sm font-medium text-white">
                      {instructor.registroProfesional}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Experiencia y Certificaciones */}
            <div className="bg-panel-tarjeta border border-panel-linea rounded-lg p-5">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-panel-menta/15 rounded-lg flex items-center justify-center">
                  <Award className="w-4 h-4 text-panel-menta" />
                </div>
                <h3 className="font-semibold text-white">Experiencia</h3>
              </div>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-panel-texto">Años de experiencia:</span>
                  <span className="text-sm font-medium text-white">
                    {instructor.aniosExperiencia ? `${instructor.aniosExperiencia} años` : "---"}
                  </span>
                </div>
                {instructor.certificaciones !== undefined && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-panel-texto">Certificaciones:</span>
                    <span className="text-sm font-medium text-panel-menta">
                      {instructor.certificaciones}
                    </span>
                  </div>
                )}
                {instructor.horasFormacion && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-panel-texto">Horas dictadas:</span>
                    <span className="text-sm font-medium text-white">
                      {instructor.horasFormacion} horas
                    </span>
                  </div>
                )}
                {instructor.cursosActivos !== undefined && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-panel-texto">Cursos activos:</span>
                    <span className="text-sm font-medium text-blue-300">
                      {instructor.cursosActivos}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Áreas de Especialización */}
          {instructor.areasEspecializacion && (
            <div className="bg-panel-tarjeta border border-panel-linea rounded-lg p-5 mb-6">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 bg-indigo-400/20 rounded-lg flex items-center justify-center">
                  <Briefcase className="w-4 h-4 text-indigo-300" />
                </div>
                <h3 className="font-semibold text-white">Áreas de Especialización</h3>
              </div>
              <p className="text-sm text-panel-texto">
                {instructor.areasEspecializacion}
              </p>
            </div>
          )}

          {/* Cursos Dictados */}
          {instructor.cursosDictados && (
            <div className="bg-panel-tarjeta border border-panel-linea rounded-lg p-5 mb-6">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 bg-amber-400/20 rounded-lg flex items-center justify-center">
                  <FileText className="w-4 h-4 text-amber-300" />
                </div>
                <h3 className="font-semibold text-white">Cursos Dictados</h3>
              </div>
              <p className="text-sm text-panel-texto">
                {instructor.cursosDictados}
              </p>
            </div>
          )}

          {/* Información del Sistema */}
          <div className="bg-white/5 border border-panel-linea rounded-lg p-5">
            <h3 className="font-semibold text-white mb-3">Información del Sistema</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
              {instructor.id && (
                <div>
                  <span className="text-panel-texto">ID del instructor:</span>
                  <p className="font-medium text-white">#{instructor.id}</p>
                </div>
              )}
              <div>
                <span className="text-panel-texto">Estado:</span>
                <p className="font-medium text-white">{instructor.estado || "Activo"}</p>
              </div>
              {instructor.fechaRegistro && (
                <div>
                  <span className="text-panel-texto">Registrado:</span>
                  <p className="font-medium text-white">{instructor.fechaRegistro}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex justify-end gap-3 px-6 py-4 border-t bg-white/5">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cerrar
          </Button>
          {onOpenCertifications && (
            <Button 
              variant="outline"
              onClick={() => {
                onOpenChange(false);
                onOpenCertifications(instructor);
              }}
              className="border-panel-menta/50 text-panel-menta hover:bg-panel-menta/15"
            >
              <Award className="w-4 h-4 mr-2" />
              Ver Certificaciones
            </Button>
          )}
          <Button className="bg-gradient-to-r from-panel-menta to-panel-cian text-panel-tinta hover:brightness-110">
            Editar Instructor
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

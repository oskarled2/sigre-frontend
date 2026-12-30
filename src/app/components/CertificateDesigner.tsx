import { useState, useEffect } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Download, Award, User, Calendar, GraduationCap } from "lucide-react";
import { toast } from "sonner@2.0.3";
import { VentanaCertificado } from "./VentanaCertificado";
import { VistaDiploma } from "./Diploma";
import { SelectorDiseno } from "./SelectorDiseno";
import { descargarDiploma } from "../lib/diplomaPdf";
import { todayISO } from "../lib/dates";
import { INSTITUCION_SIN_DATOS_LEGALES, programaDeCurso, type DatosDiploma, type DisenoDiploma } from "../models/diploma";

/** Lo escrito a mano no queda registrado: solo es un diploma válido el que se emite al aprobar un curso. */
const AVISO_BORRADOR = "BORRADOR · SIN VALIDEZ";

interface CertificateDesignerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  certificate?: any;
}

export function CertificateDesigner({ open, onOpenChange, certificate }: CertificateDesignerProps) {
  const [diseno, setDiseno] = useState<DisenoDiploma>("ECM");
  const [formData, setFormData] = useState({
    participante: "",
    documento: "",
    curso: "",
    fechaInicio: "",
    fechaFin: "",
    instructor: "",
    duracion: "",
    lugarEmision: "Cartagena de Indias",
    numeroRegistro: "",
    empresa: "",
    arl: "",
  });
  

  useEffect(() => {
    if (certificate) {
      setFormData({
        participante: certificate.participante || "",
        documento: certificate.documento || "",
        curso: certificate.curso || "",
        fechaInicio: certificate.fechaInicio || "",
        fechaFin: certificate.fechaFin || "",
        instructor: certificate.instructor || "",
        duracion: certificate.duracion || "40",
        lugarEmision: certificate.lugarEmision || "Cartagena de Indias",
        numeroRegistro: certificate.numeroRegistro || "",
        empresa: "",
        arl: "",
      });
    } else {
      // Valores por defecto para nuevo certificado
      setFormData({
        participante: "",
        documento: "",
        curso: "",
        fechaInicio: todayISO(),
        fechaFin: todayISO(),
        instructor: "",
        duracion: "40",
        lugarEmision: "Cartagena de Indias",
        numeroRegistro: `CERT-${Date.now().toString().slice(-6)}`,
        empresa: "",
        arl: "",
      });
    }
  }, [certificate, open]);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const datos: DatosDiploma = {
    diseno,
    numero: formData.numeroRegistro,
    nombreParticipante: formData.participante,
    tipoDocumento: formData.documento && "C.C.",
    numeroDocumento: formData.documento,
    nombreCurso: formData.curso,
    ...programaDeCurso(formData.curso),
    duracionHoras: Number(formData.duracion),
    fechaInicio: formData.fechaInicio,
    fechaFin: formData.fechaFin,
    fechaExpedicion: formData.fechaFin || todayISO(),
    empresa: formData.empresa,
    arl: formData.arl,
    entrenador: formData.instructor,
    institucion: { ...INSTITUCION_SIN_DATOS_LEGALES, ciudad: formData.lugarEmision || "Cartagena" },
  };

  const handleDownloadPDF = async () => {
    const aviso = toast.loading("Generando PDF…");
    try {
      const archivo = await descargarDiploma(datos, AVISO_BORRADOR);
      toast.success("Diploma descargado", { id: aviso, description: archivo });
    } catch {
      toast.error("No se pudo generar el PDF. Inténtalo de nuevo", { id: aviso });
    }
  };

  if (!open) return null;

  return (
    <VentanaCertificado
      titulo={certificate ? "Editar Certificado" : "Diseñar Nuevo Certificado"}
      descripcion="Complete los datos y vea la vista previa en tiempo real"
      colorBarra="from-panel-tinta to-panel-linea"
      onClose={() => onOpenChange(false)}
    >
      {/* Content */}
      <div className="flex-1 min-h-0 overflow-y-auto md:overflow-hidden flex flex-col md:flex-row">
        {/* Form Section - Left Side */}
        <div className="w-full md:w-80 lg:w-96 shrink-0 border-r md:overflow-y-auto p-6 bg-white/5">
          <div className="space-y-6">
            <div className="bg-panel-menta/15 border border-panel-menta/50 rounded-lg p-4">
              <h3 className="font-semibold text-panel-menta mb-1">Información del Certificado</h3>
              <p className="text-sm text-panel-menta">
                Complete los datos para generar el certificado
              </p>
            </div>

            {/* Información del Participante */}
            <div className="space-y-4">
              <h4 className="font-semibold text-white flex items-center gap-2">
                <User className="w-4 h-4" />
                Datos del Participante
              </h4>
              
              <div>
                <Label htmlFor="participante">
                  Nombre Completo <span className="text-red-300">*</span>
                </Label>
                <Input
                  id="participante"
                  value={formData.participante}
                  onChange={(e) => handleInputChange("participante", e.target.value)}
                  placeholder="Ej: Carlos Alberto Rodríguez"
                />
              </div>

              <div>
                <Label htmlFor="documento">Documento de Identidad</Label>
                <Input
                  id="documento"
                  value={formData.documento}
                  onChange={(e) => handleInputChange("documento", e.target.value)}
                  placeholder="Ej: 1.234.567-8"
                />
              </div>
            </div>

            {/* Información del Curso */}
            <div className="space-y-4">
              <h4 className="font-semibold text-white flex items-center gap-2">
                <GraduationCap className="w-4 h-4" />
                Datos del Curso
              </h4>

              <div>
                <Label htmlFor="curso">
                  Nombre del Curso <span className="text-red-300">*</span>
                </Label>
                <Select
                  value={formData.curso}
                  onValueChange={(value) => handleInputChange("curso", value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccione el curso" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Trabajos en Alturas">Trabajos en Alturas</SelectItem>
                    <SelectItem value="Seguridad Industrial">Seguridad Industrial</SelectItem>
                    <SelectItem value="Primeros Auxilios">Primeros Auxilios</SelectItem>
                    <SelectItem value="Espacios Confinados">Espacios Confinados</SelectItem>
                    <SelectItem value="Riesgo Eléctrico">Riesgo Eléctrico</SelectItem>
                    <SelectItem value="Manejo de Extintores">Manejo de Extintores</SelectItem>
                    <SelectItem value="SGSST">Sistema de Gestión SST</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="duracion">Duración (horas)</Label>
                <Input
                  id="duracion"
                  type="number"
                  value={formData.duracion}
                  onChange={(e) => handleInputChange("duracion", e.target.value)}
                  placeholder="Ej: 40"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="fechaInicio">Fecha de Inicio</Label>
                  <Input
                    id="fechaInicio"
                    type="date"
                    value={formData.fechaInicio}
                    onChange={(e) => handleInputChange("fechaInicio", e.target.value)}
                  />
                </div>

                <div>
                  <Label htmlFor="fechaFin">Fecha de Fin</Label>
                  <Input
                    id="fechaFin"
                    type="date"
                    value={formData.fechaFin}
                    onChange={(e) => handleInputChange("fechaFin", e.target.value)}
                  />
                </div>
              </div>

            </div>

            {/* Información Adicional */}
            <div className="space-y-4">
              <h4 className="font-semibold text-white flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                Información Adicional
              </h4>

              <div>
                <Label htmlFor="instructor">Instructor</Label>
                <Select
                  value={formData.instructor}
                  onValueChange={(value) => handleInputChange("instructor", value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccione instructor" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Ing. María González">Ing. María González</SelectItem>
                    <SelectItem value="Ing. Pedro Martínez">Ing. Pedro Martínez</SelectItem>
                    <SelectItem value="Dr. Jorge Ramírez">Dr. Jorge Ramírez</SelectItem>
                    <SelectItem value="Ing. Carlos Ruiz">Ing. Carlos Ruiz</SelectItem>
                    <SelectItem value="Ing. Ana Méndez">Ing. Ana Méndez</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="lugarEmision">Lugar de Emisión</Label>
                <Input
                  id="lugarEmision"
                  value={formData.lugarEmision}
                  onChange={(e) => handleInputChange("lugarEmision", e.target.value)}
                  placeholder="Ej: Cartagena de Indias"
                />
              </div>

              <div>
                <Label htmlFor="numeroRegistro">Número de Registro</Label>
                <Input
                  id="numeroRegistro"
                  value={formData.numeroRegistro}
                  onChange={(e) => handleInputChange("numeroRegistro", e.target.value)}
                  placeholder="Ej: CERT-123456"
                />
              </div>

              <div>
                <Label htmlFor="empresa">Empresa</Label>
                <Input id="empresa" value={formData.empresa} onChange={(e) => handleInputChange("empresa", e.target.value)} />
              </div>

              <div>
                <Label htmlFor="arl">ARL</Label>
                <Input id="arl" value={formData.arl} onChange={(e) => handleInputChange("arl", e.target.value)} />
              </div>

            </div>
          </div>
        </div>

        {/* Preview Section - Right Side */}
        <div className="md:flex-1 min-w-0 md:overflow-y-auto p-6 bg-white/10">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-semibold text-white">Vista Previa del Certificado</h3>
            <SelectorDiseno valor={diseno} onCambiar={setDiseno} />
            <Button
              onClick={handleDownloadPDF}
              className="bg-panel-linea text-white hover:bg-panel-linea/80"
              disabled={!formData.participante || !formData.curso}
            >
              <Download className="w-4 h-4 mr-2" />
              Descargar PDF
            </Button>
          </div>

          <div className="mx-auto max-w-5xl">
            <VistaDiploma datos={datos} aviso={AVISO_BORRADOR} />
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="flex flex-wrap gap-3 justify-between items-center px-6 py-4 border-t bg-white/5">
        <Button variant="outline" onClick={() => onOpenChange(false)}>
          Cancelar
        </Button>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline">
            Guardar Borrador
          </Button>
          <Button
            onClick={handleDownloadPDF}
            className="bg-gradient-to-r from-panel-menta to-panel-cian text-panel-tinta hover:brightness-110"
            disabled={!formData.participante || !formData.curso}
          >
            <Download className="w-4 h-4 mr-2" />
            Generar y Descargar
          </Button>
        </div>
      </div>
    </VentanaCertificado>
  );
}

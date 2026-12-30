import { useState } from "react";
import { Plus, Search, FileText, Download } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { CertificateDesigner } from "./CertificateDesigner";
import { Pagination } from "./Pagination";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./ui/table";
import { Badge } from "./ui/badge";
import { StatCard } from "./StatCard";
import { Award, Clock, TrendingUp } from "lucide-react";
import { can, mismoInstructor, type SessionUser } from "../lib/roles";
import { toast } from "sonner@2.0.3";
import { descargarDiploma } from "../lib/diplomaPdf";
import { INSTITUCION_SIN_DATOS_LEGALES, programaDeCurso } from "../models/diploma";

export interface Certificate {
  id: number;
  participante: string;
  curso: string;
  fechaEmision: string;
  estado: "emitido" | "pendiente" | "anulado";
  instructor: string;
  calificacion: string;
}

export const mockCertificates: Certificate[] = [
  {
    id: 1,
    participante: "Maria Perez",
    curso: "Coordinador de Trabajo en Alturas",
    fechaEmision: "07/08/2026",
    estado: "emitido",
    instructor: "Carlos Ortega",
    calificacion: "95"
  },
  {
    id: 2,
    participante: "María Fernanda Gómez",
    curso: "Seguridad Industrial",
    fechaEmision: "18/03/2026",
    estado: "emitido",
    instructor: "Pedro Martínez",
    calificacion: "88"
  },
  {
    id: 3,
    participante: "Diana Patricia Mora",
    curso: "Primeros Auxilios",
    fechaEmision: "16/09/2026",
    estado: "emitido",
    instructor: "Jorge Ramírez",
    calificacion: "92"
  },
  {
    id: 4,
    participante: "Luis Fernando Torres",
    curso: "Coordinador de Trabajo en Alturas",
    fechaEmision: "07/08/2026",
    estado: "pendiente",
    instructor: "Carlos Ortega",
    calificacion: "81"
  },
  {
    id: 5,
    participante: "Ana Patricia Silva",
    curso: "Espacios Confinados",
    fechaEmision: "22/05/2026",
    estado: "anulado",
    instructor: "Ana Méndez",
    calificacion: "64"
  }
];

function getEstadoBadge(estado: Certificate["estado"]) {
  switch (estado) {
    case "emitido":
      return <Badge className="bg-green-400/20 text-green-200">Emitido</Badge>;
    case "pendiente":
      return <Badge className="bg-yellow-400/20 text-yellow-200">Pendiente</Badge>;
    case "anulado":
      return <Badge className="bg-red-400/20 text-red-200">Anulado</Badge>;
  }
}

const PAGE_SIZE = 5;

interface CertificateManagementProps {
  user: SessionUser;
}

export function CertificateManagementNew({ user }: CertificateManagementProps) {
  const esParticipante = user.role === "participante";
  const puedeEmitir = can.emitirCertificados(user.role);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [isDesignerOpen, setIsDesignerOpen] = useState(false);
  const [selectedCertificate, setSelectedCertificate] = useState<Certificate | null>(null);

  const handleNewCertificate = () => {
    setSelectedCertificate(null);
    setIsDesignerOpen(true);
  };

  const handleEditCertificate = (certificate: Certificate) => {
    setSelectedCertificate(certificate);
    setIsDesignerOpen(true);
  };

  const handleDownloadCertificate = async (certificate: Certificate) => {
    const [dia, mes, anio] = certificate.fechaEmision.split("/");
    const fecha = `${anio}-${mes}-${dia}`;
    const aviso = toast.loading("Generando PDF…");
    try {
      const archivo = await descargarDiploma(
        {
          diseno: "ECM",
          numero: "",
          nombreParticipante: certificate.participante,
          nombreCurso: certificate.curso,
          ...programaDeCurso(certificate.curso),
          duracionHoras: 40,
          fechaInicio: fecha,
          fechaFin: fecha,
          fechaExpedicion: fecha,
          entrenador: certificate.instructor,
          institucion: INSTITUCION_SIN_DATOS_LEGALES,
        },
        "EJEMPLO · SIN VALIDEZ",
      );
      toast.success("Diploma descargado", { id: aviso, description: archivo });
    } catch {
      toast.error("No se pudo generar el PDF. Inténtalo de nuevo", { id: aviso });
    }
  };

  // Cada rol ve solo los certificados que le corresponden.
  const visibles = mockCertificates.filter((cert) => {
    if (esParticipante) return cert.participante === user.nombre;
    if (user.role === "instructor") return mismoInstructor(cert.instructor, user.nombre);
    return true;
  });

  const conNota = visibles.filter((c) => c.estado !== "anulado");
  const promedio = conNota.length
    ? Math.round(conNota.reduce((acc, c) => acc + Number(c.calificacion), 0) / conNota.length)
    : 0;

  const stats = [
    { label: "Total certificados", value: visibles.length, icon: FileText, color: "orange" as const },
    { label: "Emitidos", value: visibles.filter((c) => c.estado === "emitido").length, icon: Award, color: "green" as const },
    { label: "Pendientes", value: visibles.filter((c) => c.estado === "pendiente").length, icon: Clock, color: "yellow" as const },
    { label: "Calificación promedio", value: `${promedio}%`, icon: TrendingUp, color: "purple" as const },
  ];

  const filteredCertificatesAll = visibles.filter(cert => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      cert.participante.toLowerCase().includes(query) ||
      cert.curso.toLowerCase().includes(query) ||
      cert.instructor.toLowerCase().includes(query)
    );
  });

  const totalPages = Math.max(1, Math.ceil(filteredCertificatesAll.length / PAGE_SIZE));
  const page = Math.min(currentPage, totalPages);
  const filteredCertificates = filteredCertificatesAll.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="p-4 sm:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Page Header */}
        <div>
          <h1 className="text-3xl font-bold text-white">
            {esParticipante ? "Mis certificados" : "Gestión de certificados"}
          </h1>
          <p className="mt-2 text-panel-texto">
            {esParticipante
              ? "Descarga en PDF los certificados de los cursos que aprobaste"
              : "Diseñe, genere y administre certificados de formación en seguridad industrial"}
          </p>
        </div>

        {/* Action Buttons */}
        {puedeEmitir && (
        <div className="flex flex-wrap gap-3">
          <Button 
            className="bg-gradient-to-r from-panel-menta to-panel-cian text-panel-tinta hover:brightness-110 shadow-md"
            onClick={handleNewCertificate}
          >
            <Plus className="w-4 h-4 mr-2" />
            Nuevo certificado
          </Button>
          <Button
            variant="outline"
            className="shadow-md"
            onClick={() => toast.info("Exportar listado", { description: "Disponible en la siguiente versión" })}
          >
            <Download className="w-4 h-4 mr-2" />
            Exportar listado
          </Button>
        </div>
        )}

        {/* Help Card */}
        {puedeEmitir && (
        <div className="bg-white/5 rounded-xl p-6 border border-blue-400/40">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 bg-gradient-to-br from-panel-cian to-panel-menta rounded-lg flex items-center justify-center flex-shrink-0">
              <Download className="w-6 h-6 text-panel-tinta" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-white mb-2">
                Descarga de certificados en PDF
              </h3>
              <p className="text-sm text-panel-texto mb-3">
                Los certificados se descargan automáticamente en tu equipo local en formato PDF, en una hoja A4 horizontal.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                <div className="bg-panel-tarjeta rounded-lg p-3 border border-blue-400/40">
                  <p className="font-semibold text-blue-200 mb-1">Descarga rápida</p>
                  <p className="text-panel-texto">Haz clic en el botón <strong className="text-green-300">PDF</strong> en la tabla para descarga instantánea</p>
                </div>
                <div className="bg-panel-tarjeta rounded-lg p-3 border border-blue-400/40">
                  <p className="font-semibold text-blue-200 mb-1">Diseñador</p>
                  <p className="text-panel-texto">Usa <strong className="text-panel-menta">Ver</strong> para editar y personalizar antes de descargar</p>
                </div>
                <div className="bg-panel-tarjeta rounded-lg p-3 border border-blue-400/40">
                  <p className="font-semibold text-blue-200 mb-1">Ubicación</p>
                  <p className="text-panel-texto">Los archivos se guardan en tu carpeta de <strong>Descargas</strong></p>
                </div>
              </div>
            </div>
          </div>
        </div>
        )}

        {/* Search Bar */}
        <div className="bg-panel-tarjeta rounded-xl p-4 sm:p-6 shadow-md border border-panel-linea">
          <label htmlFor="buscar-certificados" className="sr-only">Buscar certificados</label>
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-panel-texto" />
            <Input
              id="buscar-certificados"
              type="search"
              placeholder="Buscar por participante, curso o instructor…"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="pl-10 border-panel-linea focus:border-panel-menta/50 focus:ring-panel-menta/50"
            />
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((st) => (
            <StatCard key={st.label} {...st} />
          ))}
        </div>

        {/* Certificates Table */}
        <div className="space-y-6">
          <h2 className="text-xl font-semibold text-white">
            Listado de certificados <span className="text-panel-texto font-normal text-base">({filteredCertificatesAll.length})</span>
          </h2>
          
          <div className="bg-panel-tarjeta rounded-xl shadow-md border border-panel-linea overflow-hidden">
            <div className="border border-panel-linea rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow className="bg-white/5">
                    <TableHead className="w-16">#</TableHead>
                    <TableHead>Participante</TableHead>
                    <TableHead>Curso</TableHead>
                    {!esParticipante && <TableHead>Instructor</TableHead>}
                    <TableHead className="w-32">Calificación</TableHead>
                    <TableHead className="w-32">Fecha Emisión</TableHead>
                    <TableHead className="w-32">Estado</TableHead>
                    <TableHead className="w-32">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredCertificates.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-8 text-panel-texto">
                        {esParticipante ? "Aún no tienes certificados emitidos" : "No se encontraron certificados"}
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredCertificates.map((cert) => (
                      <TableRow key={cert.id} className="hover:bg-white/5">
                        <TableCell>{cert.id}</TableCell>
                        <TableCell className="font-medium">{cert.participante}</TableCell>
                        <TableCell>{cert.curso}</TableCell>
                        {!esParticipante && <TableCell className="text-panel-texto">{cert.instructor}</TableCell>}
                        <TableCell>
                          <span className="font-medium text-white">{cert.calificacion}%</span>
                        </TableCell>
                        <TableCell>{cert.fechaEmision}</TableCell>
                        <TableCell>{getEstadoBadge(cert.estado)}</TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            {puedeEmitir && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleEditCertificate(cert)}
                              className="text-panel-menta hover:text-white hover:bg-panel-menta/15"
                              title="Ver y editar certificado"
                            >
                              <FileText className="w-4 h-4 mr-1" />
                              Ver
                            </Button>
                            )}
                            {(puedeEmitir || cert.estado === "emitido") && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDownloadCertificate(cert)}
                              className="text-green-200 hover:text-green-200 hover:bg-green-400/10"
                              title="Descargar certificado en PDF"
                            >
                              <Download className="w-4 h-4 mr-1" />
                              PDF
                            </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
          
          {totalPages > 1 && (
            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setCurrentPage} />
          )}
        </div>

        {/* Certificate Designer Dialog */}
        {puedeEmitir && (
        <CertificateDesigner
          open={isDesignerOpen}
          onOpenChange={setIsDesignerOpen}
          certificate={selectedCertificate}
        />
        )}
      </div>
    </div>
  );
}

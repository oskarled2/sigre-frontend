import { useState } from "react";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { 
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  AreaChart, Area
} from "recharts";
import { 
  Download, FileText, TrendingUp, Users, Award, Calendar,
  CheckCircle, Clock, AlertCircle, BookOpen, Target, Activity,
  Filter, FileSpreadsheet
} from "lucide-react";
import { toast } from "sonner@2.0.3";

// Mock data para gráficos
const eventosData = [
  { mes: "Ene", eventos: 12, participantes: 145, certificados: 120 },
  { mes: "Feb", eventos: 15, participantes: 178, certificados: 156 },
  { mes: "Mar", eventos: 18, participantes: 210, certificados: 189 },
  { mes: "Abr", eventos: 14, participantes: 167, certificados: 145 },
  { mes: "May", eventos: 20, participantes: 234, certificados: 210 },
  { mes: "Jun", eventos: 22, participantes: 256, certificados: 228 },
];

const cursosPopularesData = [
  { nombre: "Trabajos en Alturas", participantes: 245, color: "#00d9b0" },
  { nombre: "Seguridad Industrial", participantes: 198, color: "#00d9b0" },
  { nombre: "Primeros Auxilios", participantes: 167, color: "#00d9b0" },
  { nombre: "Manejo de Sustancias", participantes: 134, color: "#00d9b0" },
  { nombre: "Espacios Confinados", participantes: 112, color: "#00d9b0" },
];

const tasaAprobacionData = [
  { categoria: "Aprobados", valor: 89, color: "#00d9b0" },
  { categoria: "Reprobados", valor: 8, color: "#fca5a5" },
  { categoria: "En Proceso", valor: 3, color: "#fbbf24" },
];

const asistenciaData = [
  { semana: "Sem 1", asistencia: 92, inasistencia: 8 },
  { semana: "Sem 2", asistencia: 88, inasistencia: 12 },
  { semana: "Sem 3", asistencia: 95, inasistencia: 5 },
  { semana: "Sem 4", asistencia: 90, inasistencia: 10 },
];

const instructoresData = [
  { nombre: "Ing. María González", cursos: 24, calificacion: 4.9, participantes: 312 },
  { nombre: "Ing. Pedro Martínez", cursos: 20, calificacion: 4.8, participantes: 276 },
  { nombre: "Dr. Jorge Ramírez", cursos: 18, calificacion: 4.7, participantes: 245 },
  { nombre: "Ing. Ana Torres", cursos: 16, calificacion: 4.8, participantes: 198 },
  { nombre: "Lic. Carlos Ruiz", cursos: 14, calificacion: 4.6, participantes: 167 },
];

const certificacionesMensuales = [
  { mes: "Ene", cantidad: 120 },
  { mes: "Feb", cantidad: 156 },
  { mes: "Mar", cantidad: 189 },
  { mes: "Abr", cantidad: 145 },
  { mes: "May", cantidad: 210 },
  { mes: "Jun", cantidad: 228 },
];

export function ReportsManagement() {
  const [periodo, setPeriodo] = useState("6meses");
  const [tipoReporte, setTipoReporte] = useState("general");
  const [activeTab, setActiveTab] = useState("general");

  const handleExportPDF = () => {
    toast.success("Exportando a PDF", {
      description: "El reporte se está generando y descargará en breve"
    });
  };

  const handleExportExcel = () => {
    toast.success("Exportando a Excel", {
      description: "El archivo se está generando y descargará en breve"
    });
  };

  const handleGenerateReport = () => {
    toast.info("Generando reporte personalizado", {
      description: "Por favor espere mientras procesamos los datos"
    });
  };

  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white">
              Reportes y estadísticas
            </h1>
            <p className="mt-2 text-panel-texto">
              Análisis detallado del desempeño del sistema de formación en seguridad
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            <Select value={periodo} onValueChange={setPeriodo}>
              <SelectTrigger className="w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1mes">Último mes</SelectItem>
                <SelectItem value="3meses">Últimos 3 meses</SelectItem>
                <SelectItem value="6meses">Últimos 6 meses</SelectItem>
                <SelectItem value="1ano">Último año</SelectItem>
                <SelectItem value="todo">Todo el período</SelectItem>
              </SelectContent>
            </Select>
            
            <Button 
              variant="outline"
              onClick={handleExportExcel}
              className="border-green-400 text-green-300 hover:bg-green-400/10"
            >
              <FileSpreadsheet className="w-4 h-4 mr-2" />
              Excel
            </Button>
            
            <Button 
              variant="outline"
              onClick={handleExportPDF}
              className="border-red-400 text-red-300 hover:bg-red-400/10"
            >
              <FileText className="w-4 h-4 mr-2" />
              PDF
            </Button>
            
            <Button 
              onClick={handleGenerateReport}
              className="bg-gradient-to-r from-panel-menta to-panel-cian text-panel-tinta hover:brightness-110"
            >
              <Download className="w-4 h-4 mr-2" />
              Generar Reporte
            </Button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="border-panel-menta/50 p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-panel-cian to-panel-menta rounded-lg flex items-center justify-center">
                <Calendar className="w-6 h-6 text-panel-tinta" />
              </div>
              <TrendingUp className="w-5 h-5 text-panel-menta" />
            </div>
            <p className="text-sm text-panel-menta mb-1">Total Eventos</p>
            <p className="text-3xl font-bold text-panel-menta">124</p>
            <p className="text-xs text-panel-menta mt-2">+15% vs mes anterior</p>
          </Card>

          <Card className="border-blue-400/40 p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-panel-cian to-panel-menta rounded-lg flex items-center justify-center">
                <Users className="w-6 h-6 text-panel-tinta" />
              </div>
              <TrendingUp className="w-5 h-5 text-blue-300" />
            </div>
            <p className="text-sm text-blue-200 mb-1">Participantes Activos</p>
            <p className="text-3xl font-bold text-blue-200">1,456</p>
            <p className="text-xs text-blue-300 mt-2">+8% vs mes anterior</p>
          </Card>

          <Card className="border-green-400/40 p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-panel-cian to-panel-menta rounded-lg flex items-center justify-center">
                <Award className="w-6 h-6 text-panel-tinta" />
              </div>
              <TrendingUp className="w-5 h-5 text-green-300" />
            </div>
            <p className="text-sm text-green-200 mb-1">Certificados Emitidos</p>
            <p className="text-3xl font-bold text-green-200">1,048</p>
            <p className="text-xs text-green-300 mt-2">+12% vs mes anterior</p>
          </Card>

          <Card className="border-purple-400/40 p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-panel-cian to-panel-menta rounded-lg flex items-center justify-center">
                <Target className="w-6 h-6 text-panel-tinta" />
              </div>
              <CheckCircle className="w-5 h-5 text-purple-300" />
            </div>
            <p className="text-sm text-purple-200 mb-1">Tasa de Aprobación</p>
            <p className="text-3xl font-bold text-purple-200">89%</p>
            <p className="text-xs text-purple-300 mt-2">Meta: 85%</p>
          </Card>
        </div>

        {/* Tabs para diferentes vistas */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="general">General</TabsTrigger>
            <TabsTrigger value="eventos">Eventos</TabsTrigger>
            <TabsTrigger value="participantes">Participantes</TabsTrigger>
            <TabsTrigger value="certificados">Certificados</TabsTrigger>
            <TabsTrigger value="instructores">Instructores</TabsTrigger>
          </TabsList>

          {/* TAB GENERAL */}
          <TabsContent value="general" className="space-y-6 mt-6">
            {/* Gráfico de tendencias */}
            <Card className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="font-semibold text-white">Tendencias Generales</h3>
                  <p className="text-sm text-panel-texto">Evolución de eventos, participantes y certificados</p>
                </div>
                <Activity className="w-5 h-5 text-panel-menta" />
              </div>
              <ResponsiveContainer width="100%" height={350}>
                <LineChart data={eventosData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#47707e" />
                  <XAxis dataKey="mes" stroke="#d3e1e7" />
                  <YAxis stroke="#d3e1e7" />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#1d3039', 
                      border: '1px solid #47707e',
                      borderRadius: '8px'
                    }} 
                  />
                  <Legend />
                  <Line 
                    type="monotone" 
                    dataKey="eventos" 
                    stroke="#00d9b0" 
                    strokeWidth={3}
                    name="Eventos"
                    dot={{ fill: '#00d9b0', r: 4 }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="participantes" 
                    stroke="#5cc8ff" 
                    strokeWidth={3}
                    name="Participantes"
                    dot={{ fill: '#5cc8ff', r: 4 }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="certificados" 
                    stroke="#fbbf24" 
                    strokeWidth={3}
                    name="Certificados"
                    dot={{ fill: '#fbbf24', r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Cursos más populares */}
              <Card className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="font-semibold text-white">Cursos Más Populares</h3>
                    <p className="text-sm text-panel-texto">Top 5 por participantes</p>
                  </div>
                  <BookOpen className="w-5 h-5 text-panel-menta" />
                </div>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={cursosPopularesData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#47707e" />
                    <XAxis type="number" stroke="#d3e1e7" />
                    <YAxis dataKey="nombre" type="category" width={150} stroke="#d3e1e7" />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: '#1d3039', 
                        border: '1px solid #47707e',
                        borderRadius: '8px'
                      }} 
                    />
                    <Bar dataKey="participantes" radius={[0, 8, 8, 0]}>
                      {cursosPopularesData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </Card>

              {/* Tasa de aprobación */}
              <Card className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="font-semibold text-white">Tasa de Aprobación</h3>
                    <p className="text-sm text-panel-texto">Distribución de resultados</p>
                  </div>
                  <Target className="w-5 h-5 text-green-300" />
                </div>
                <div className="flex items-center justify-between">
                  <ResponsiveContainer width="50%" height={250}>
                    <PieChart>
                      <Pie
                        data={tasaAprobacionData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={90}
                        paddingAngle={5}
                        dataKey="valor"
                      >
                        {tasaAprobacionData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="space-y-3 flex-1">
                    {tasaAprobacionData.map((item, index) => (
                      <div key={index} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div 
                            className="w-4 h-4 rounded"
                            style={{ backgroundColor: item.color }}
                          ></div>
                          <span className="text-sm text-panel-texto">{item.categoria}</span>
                        </div>
                        <span className="font-semibold text-white">{item.valor}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>
            </div>
          </TabsContent>

          {/* TAB EVENTOS */}
          <TabsContent value="eventos" className="space-y-6 mt-6">
            <Card className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="font-semibold text-white">Eventos por Mes</h3>
                  <p className="text-sm text-panel-texto">Cantidad de eventos realizados</p>
                </div>
                <Calendar className="w-5 h-5 text-panel-menta" />
              </div>
              <ResponsiveContainer width="100%" height={350}>
                <AreaChart data={eventosData}>
                  <defs>
                    <linearGradient id="colorEventos" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00d9b0" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#00d9b0" stopOpacity={0.1}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#47707e" />
                  <XAxis dataKey="mes" stroke="#d3e1e7" />
                  <YAxis stroke="#d3e1e7" />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#1d3039', 
                      border: '1px solid #47707e',
                      borderRadius: '8px'
                    }} 
                  />
                  <Area 
                    type="monotone" 
                    dataKey="eventos" 
                    stroke="#00d9b0" 
                    strokeWidth={3}
                    fillOpacity={1} 
                    fill="url(#colorEventos)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            </Card>

            {/* Estadísticas de eventos */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-green-400/20 rounded-lg flex items-center justify-center">
                    <CheckCircle className="w-6 h-6 text-green-300" />
                  </div>
                  <div>
                    <p className="text-sm text-panel-texto">Eventos Completados</p>
                    <p className="text-2xl font-bold text-white">98</p>
                  </div>
                </div>
              </Card>

              <Card className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-blue-400/20 rounded-lg flex items-center justify-center">
                    <Clock className="w-6 h-6 text-blue-300" />
                  </div>
                  <div>
                    <p className="text-sm text-panel-texto">En Progreso</p>
                    <p className="text-2xl font-bold text-white">18</p>
                  </div>
                </div>
              </Card>

              <Card className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-panel-menta/15 rounded-lg flex items-center justify-center">
                    <Calendar className="w-6 h-6 text-panel-menta" />
                  </div>
                  <div>
                    <p className="text-sm text-panel-texto">Próximos</p>
                    <p className="text-2xl font-bold text-white">8</p>
                  </div>
                </div>
              </Card>
            </div>
          </TabsContent>

          {/* TAB PARTICIPANTES */}
          <TabsContent value="participantes" className="space-y-6 mt-6">
            <Card className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="font-semibold text-white">Participantes por Mes</h3>
                  <p className="text-sm text-panel-texto">Crecimiento de la base de estudiantes</p>
                </div>
                <Users className="w-5 h-5 text-blue-300" />
              </div>
              <ResponsiveContainer width="100%" height={350}>
                <BarChart data={eventosData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#47707e" />
                  <XAxis dataKey="mes" stroke="#d3e1e7" />
                  <YAxis stroke="#d3e1e7" />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#1d3039', 
                      border: '1px solid #47707e',
                      borderRadius: '8px'
                    }} 
                  />
                  <Bar dataKey="participantes" fill="#5cc8ff" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Card>

            {/* Asistencia */}
            <Card className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="font-semibold text-white">Asistencia Promedio</h3>
                  <p className="text-sm text-panel-texto">Porcentaje de asistencia semanal</p>
                </div>
                <CheckCircle className="w-5 h-5 text-green-300" />
              </div>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={asistenciaData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#47707e" />
                  <XAxis dataKey="semana" stroke="#d3e1e7" />
                  <YAxis stroke="#d3e1e7" />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#1d3039', 
                      border: '1px solid #47707e',
                      borderRadius: '8px'
                    }} 
                  />
                  <Legend />
                  <Bar dataKey="asistencia" fill="#fbbf24" radius={[8, 8, 0, 0]} name="Asistencia %" />
                  <Bar dataKey="inasistencia" fill="#fca5a5" radius={[8, 8, 0, 0]} name="Inasistencia %" />
                </BarChart>
              </ResponsiveContainer>
            </Card>
          </TabsContent>

          {/* TAB CERTIFICADOS */}
          <TabsContent value="certificados" className="space-y-6 mt-6">
            <Card className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="font-semibold text-white">Certificaciones Mensuales</h3>
                  <p className="text-sm text-panel-texto">Certificados emitidos por mes</p>
                </div>
                <Award className="w-5 h-5 text-green-300" />
              </div>
              <ResponsiveContainer width="100%" height={350}>
                <AreaChart data={certificacionesMensuales}>
                  <defs>
                    <linearGradient id="colorCertificados" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#fbbf24" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#fbbf24" stopOpacity={0.1}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#47707e" />
                  <XAxis dataKey="mes" stroke="#d3e1e7" />
                  <YAxis stroke="#d3e1e7" />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#1d3039', 
                      border: '1px solid #47707e',
                      borderRadius: '8px'
                    }} 
                  />
                  <Area 
                    type="monotone" 
                    dataKey="cantidad" 
                    stroke="#fbbf24" 
                    strokeWidth={3}
                    fillOpacity={1} 
                    fill="url(#colorCertificados)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            </Card>

            {/* Estadísticas de certificados */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-green-400/20 rounded-lg flex items-center justify-center">
                    <Award className="w-6 h-6 text-green-300" />
                  </div>
                  <div>
                    <p className="text-sm text-panel-texto">Total Emitidos</p>
                    <p className="text-2xl font-bold text-white">1,048</p>
                  </div>
                </div>
              </Card>

              <Card className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-yellow-400/20 rounded-lg flex items-center justify-center">
                    <Clock className="w-6 h-6 text-yellow-300" />
                  </div>
                  <div>
                    <p className="text-sm text-panel-texto">Pendientes</p>
                    <p className="text-2xl font-bold text-white">42</p>
                  </div>
                </div>
              </Card>

              <Card className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-purple-400/20 rounded-lg flex items-center justify-center">
                    <TrendingUp className="w-6 h-6 text-purple-300" />
                  </div>
                  <div>
                    <p className="text-sm text-panel-texto">Este Mes</p>
                    <p className="text-2xl font-bold text-white">228</p>
                  </div>
                </div>
              </Card>
            </div>
          </TabsContent>

          {/* TAB INSTRUCTORES */}
          <TabsContent value="instructores" className="space-y-6 mt-6">
            <Card className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="font-semibold text-white">Rendimiento de Instructores</h3>
                  <p className="text-sm text-panel-texto">Top 5 instructores por participantes</p>
                </div>
                <Users className="w-5 h-5 text-blue-300" />
              </div>
              
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-panel-linea">
                      <th className="text-left py-3 px-4 text-sm font-semibold text-panel-texto">#</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-panel-texto">Instructor</th>
                      <th className="text-center py-3 px-4 text-sm font-semibold text-panel-texto">Cursos</th>
                      <th className="text-center py-3 px-4 text-sm font-semibold text-panel-texto">Participantes</th>
                      <th className="text-center py-3 px-4 text-sm font-semibold text-panel-texto">Calificación</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-panel-texto">Progreso</th>
                    </tr>
                  </thead>
                  <tbody>
                    {instructoresData.map((instructor, index) => (
                      <tr key={index} className="border-b border-panel-linea hover:bg-white/5">
                        <td className="py-4 px-4">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                            index === 0 ? 'bg-yellow-400/20 text-yellow-200' :
                            index === 1 ? 'bg-white/10 text-panel-texto' :
                            index === 2 ? 'bg-panel-menta/15 text-panel-menta' :
                            'bg-blue-400/20 text-blue-200'
                          }`}>
                            {index + 1}
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <p className="font-medium text-white">{instructor.nombre}</p>
                        </td>
                        <td className="py-4 px-4 text-center">
                          <span className="font-semibold text-panel-menta">{instructor.cursos}</span>
                        </td>
                        <td className="py-4 px-4 text-center">
                          <span className="font-semibold text-blue-300">{instructor.participantes}</span>
                        </td>
                        <td className="py-4 px-4 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <span className="font-semibold text-green-300">{instructor.calificacion}</span>
                            <span className="text-panel-texto text-sm">/5.0</span>
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <div className="w-full bg-white/15 rounded-full h-2">
                            <div 
                              className="bg-gradient-to-r from-panel-menta to-panel-cian h-2 rounded-full"
                              style={{ width: `${(instructor.participantes / 312) * 100}%` }}
                            ></div>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            {/* Estadísticas de instructores */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-blue-400/20 rounded-lg flex items-center justify-center">
                    <Users className="w-6 h-6 text-blue-300" />
                  </div>
                  <div>
                    <p className="text-sm text-panel-texto">Total Instructores</p>
                    <p className="text-2xl font-bold text-white">12</p>
                  </div>
                </div>
              </Card>

              <Card className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-green-400/20 rounded-lg flex items-center justify-center">
                    <CheckCircle className="w-6 h-6 text-green-300" />
                  </div>
                  <div>
                    <p className="text-sm text-panel-texto">Calificación Promedio</p>
                    <p className="text-2xl font-bold text-white">4.76</p>
                  </div>
                </div>
              </Card>

              <Card className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-panel-menta/15 rounded-lg flex items-center justify-center">
                    <BookOpen className="w-6 h-6 text-panel-menta" />
                  </div>
                  <div>
                    <p className="text-sm text-panel-texto">Cursos Activos</p>
                    <p className="text-2xl font-bold text-white">18</p>
                  </div>
                </div>
              </Card>
            </div>
          </TabsContent>
        </Tabs>

        {/* Información adicional */}
        <Card className="border-blue-400/40 p-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 bg-gradient-to-br from-panel-cian to-panel-menta rounded-lg flex items-center justify-center flex-shrink-0">
              <FileText className="w-6 h-6 text-panel-tinta" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-white mb-2">
                Exportación de reportes
              </h3>
              <p className="text-sm text-panel-texto mb-3">
                Los reportes se pueden exportar en formato PDF o Excel para análisis offline y presentaciones.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                <div className="bg-panel-tarjeta rounded-lg p-3 border border-blue-400/40">
                  <p className="font-semibold text-blue-200 mb-1">Gráficos interactivos</p>
                  <p className="text-panel-texto">Visualizaciones dinámicas con datos en tiempo real</p>
                </div>
                <div className="bg-panel-tarjeta rounded-lg p-3 border border-blue-400/40">
                  <p className="font-semibold text-blue-200 mb-1">Filtros de período</p>
                  <p className="text-panel-texto">Analiza datos por mes, trimestre o año completo</p>
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

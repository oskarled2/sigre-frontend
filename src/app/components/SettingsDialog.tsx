import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Switch } from "./ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Separator } from "./ui/separator";
import { 
  Settings, Lock, Bell, Shield, Palette, Globe,
  Moon, Sun, Monitor, Mail, MessageSquare, Calendar,
  Database, Info, Check, Eye, EyeOff
} from "lucide-react";
import { toast } from "sonner@2.0.3";
import { CambiarClave } from "./CambiarClave";
import { usaBackend } from "../services/http";

interface SettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SettingsDialog({ open, onOpenChange }: SettingsDialogProps) {
  const [activeTab, setActiveTab] = useState("cuenta");
  
  // Estados de configuración de cuenta
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  });

  // Estados de configuración general
  const [theme, setTheme] = useState("light");
  const [language, setLanguage] = useState("es");
  const [timezone, setTimezone] = useState("America/Bogota");
  const [dateFormat, setDateFormat] = useState("DD/MM/YYYY");

  // Estados de notificaciones
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(true);
  const [eventReminders, setEventReminders] = useState(true);
  const [certificateAlerts, setCertificateAlerts] = useState(true);
  const [systemUpdates, setSystemUpdates] = useState(false);
  const [marketingEmails, setMarketingEmails] = useState(false);

  // Estados de privacidad
  const [profileVisibility, setProfileVisibility] = useState("public");
  const [showEmail, setShowEmail] = useState(true);
  const [showPhone, setShowPhone] = useState(false);
  const [allowDataCollection, setAllowDataCollection] = useState(true);

  const handlePasswordChange = () => {
    if (!passwordForm.currentPassword || !passwordForm.newPassword || !passwordForm.confirmPassword) {
      toast.error("Completa todos los campos", {
        description: "Todos los campos de contraseña son obligatorios"
      });
      return;
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error("Las contraseñas no coinciden", {
        description: "La nueva contraseña y la confirmación deben ser iguales"
      });
      return;
    }

    if (passwordForm.newPassword.length < 8) {
      toast.error("Contraseña muy corta", {
        description: "La contraseña debe tener al menos 8 caracteres"
      });
      return;
    }

    // Simulación de cambio de contraseña exitoso
    toast.success("Contraseña actualizada", {
      description: "Tu contraseña ha sido cambiada exitosamente"
    });

    setPasswordForm({
      currentPassword: "",
      newPassword: "",
      confirmPassword: ""
    });
  };

  const handleSaveSettings = () => {
    toast.success("Configuración guardada", {
      description: "Tus preferencias han sido actualizadas"
    });
  };

  // El servidor solo permite cambiar la contraseña; las demás opciones son del modo demostración.
  if (usaBackend) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Cambiar contraseña</DialogTitle>
            <DialogDescription>Se cerrará tu sesión en los demás equipos.</DialogDescription>
          </DialogHeader>
          <CambiarClave
            onCambiada={() => {
              toast.success("Contraseña cambiada");
              onOpenChange(false);
            }}
          />
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="w-10 h-10 bg-gradient-to-br from-panel-cian to-panel-menta rounded-lg flex items-center justify-center">
              <Settings className="w-5 h-5 text-panel-tinta" />
            </div>
            Configuración
          </DialogTitle>
          <DialogDescription>
            Personaliza tu experiencia en el sistema SIGRE
          </DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="cuenta" className="flex items-center gap-2">
              <Lock className="w-4 h-4" />
              Cuenta
            </TabsTrigger>
            <TabsTrigger value="general" className="flex items-center gap-2">
              <Palette className="w-4 h-4" />
              General
            </TabsTrigger>
            <TabsTrigger value="notificaciones" className="flex items-center gap-2">
              <Bell className="w-4 h-4" />
              Notificaciones
            </TabsTrigger>
            <TabsTrigger value="privacidad" className="flex items-center gap-2">
              <Shield className="w-4 h-4" />
              Privacidad
            </TabsTrigger>
          </TabsList>

          {/* TAB CUENTA */}
          <TabsContent value="cuenta" className="space-y-6 mt-6">
            {/* Cambiar Contraseña */}
            <div className="bg-panel-tarjeta rounded-xl border border-panel-linea p-6">
              <h4 className="font-semibold text-white mb-4 flex items-center gap-2">
                <Lock className="w-5 h-5 text-blue-300" />
                Cambiar Contraseña
              </h4>
              
              <div className="space-y-4">
                <div>
                  <Label htmlFor="current-password">Contraseña Actual</Label>
                  <div className="relative">
                    <Input
                      id="current-password"
                      type={showCurrentPassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={passwordForm.currentPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-panel-texto hover:text-panel-texto"
                    >
                      {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <Label htmlFor="new-password">Nueva Contraseña</Label>
                  <div className="relative">
                    <Input
                      id="new-password"
                      type={showNewPassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={passwordForm.newPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-panel-texto hover:text-panel-texto"
                    >
                      {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-xs text-panel-texto mt-1">Mínimo 8 caracteres</p>
                </div>

                <div>
                  <Label htmlFor="confirm-password">Confirmar Nueva Contraseña</Label>
                  <div className="relative">
                    <Input
                      id="confirm-password"
                      type={showConfirmPassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={passwordForm.confirmPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-panel-texto hover:text-panel-texto"
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <Button 
                  onClick={handlePasswordChange}
                  className="w-full bg-panel-linea text-white hover:bg-panel-linea/80"
                >
                  Actualizar Contraseña
                </Button>
              </div>
            </div>

            {/* Sesiones Activas */}
            <div className="bg-panel-tarjeta rounded-xl border border-panel-linea p-6">
              <h4 className="font-semibold text-white mb-4 flex items-center gap-2">
                <Monitor className="w-5 h-5 text-blue-300" />
                Sesiones Activas
              </h4>
              
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-green-400/10 rounded-lg border border-green-400/40">
                  <div className="flex items-center gap-3">
                    <Monitor className="w-5 h-5 text-green-300" />
                    <div>
                      <p className="font-semibold text-white">Navegador Actual</p>
                      <p className="text-sm text-panel-texto">Windows • Chrome • Cartagena, Colombia</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-green-300">
                    <Check className="w-4 h-4" />
                    <span className="text-sm font-semibold">Activo</span>
                  </div>
                </div>

                <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-panel-linea">
                  <div className="flex items-center gap-3">
                    <Monitor className="w-5 h-5 text-panel-texto" />
                    <div>
                      <p className="font-semibold text-white">Dispositivo Móvil</p>
                      <p className="text-sm text-panel-texto">Android • Chrome • Hace 2 días</p>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" className="text-red-300 hover:text-red-300 hover:bg-red-400/10">
                    Cerrar Sesión
                  </Button>
                </div>
              </div>
            </div>

            {/* Autenticación de Dos Factores */}
            <div className="bg-panel-tarjeta rounded-xl border border-panel-linea p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h4 className="font-semibold text-white flex items-center gap-2">
                    <Shield className="w-5 h-5 text-blue-300" />
                    Autenticación de Dos Factores
                  </h4>
                  <p className="text-sm text-panel-texto mt-1">
                    Agrega una capa extra de seguridad a tu cuenta
                  </p>
                </div>
                <Switch defaultChecked={false} />
              </div>
              
              <div className="bg-blue-400/10 p-3 rounded-lg border border-blue-400/40">
                <p className="text-sm text-blue-200">
                  <strong>Recomendado:</strong> Activa 2FA para proteger mejor tu cuenta
                </p>
              </div>
            </div>
          </TabsContent>

          {/* TAB GENERAL */}
          <TabsContent value="general" className="space-y-6 mt-6">
            {/* Apariencia */}
            <div className="bg-panel-tarjeta rounded-xl border border-panel-linea p-6">
              <h4 className="font-semibold text-white mb-4 flex items-center gap-2">
                <Palette className="w-5 h-5 text-purple-300" />
                Apariencia
              </h4>
              
              <div className="space-y-4">
                <div>
                  <Label htmlFor="theme">Tema del Sistema</Label>
                  <Select value={theme} onValueChange={setTheme}>
                    <SelectTrigger id="theme">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="light">
                        <div className="flex items-center gap-2">
                          <Sun className="w-4 h-4" />
                          Claro
                        </div>
                      </SelectItem>
                      <SelectItem value="dark">
                        <div className="flex items-center gap-2">
                          <Moon className="w-4 h-4" />
                          Oscuro
                        </div>
                      </SelectItem>
                      <SelectItem value="system">
                        <div className="flex items-center gap-2">
                          <Monitor className="w-4 h-4" />
                          Sistema
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div 
                    className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                      theme === "light" ? "border-panel-menta bg-panel-menta/10" : "border-panel-linea hover:border-panel-linea"
                    }`}
                    onClick={() => setTheme("light")}
                  >
                    <div className="w-full h-20 bg-white rounded border mb-2"></div>
                    <p className="text-sm text-center font-semibold">Claro</p>
                  </div>
                  <div 
                    className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                      theme === "dark" ? "border-panel-menta bg-panel-menta/10" : "border-panel-linea hover:border-panel-linea"
                    }`}
                    onClick={() => setTheme("dark")}
                  >
                    <div className="w-full h-20 bg-gray-900 rounded border mb-2"></div>
                    <p className="text-sm text-center font-semibold">Oscuro</p>
                  </div>
                  <div 
                    className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                      theme === "system" ? "border-panel-menta bg-panel-menta/10" : "border-panel-linea hover:border-panel-linea"
                    }`}
                    onClick={() => setTheme("system")}
                  >
                    <div className="w-full h-20 bg-gradient-to-r from-white to-gray-900 rounded border mb-2"></div>
                    <p className="text-sm text-center font-semibold">Sistema</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Idioma y Región */}
            <div className="bg-panel-tarjeta rounded-xl border border-panel-linea p-6">
              <h4 className="font-semibold text-white mb-4 flex items-center gap-2">
                <Globe className="w-5 h-5 text-purple-300" />
                Idioma y Región
              </h4>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="language">Idioma</Label>
                  <Select value={language} onValueChange={setLanguage}>
                    <SelectTrigger id="language">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="es">🇪🇸 Español</SelectItem>
                      <SelectItem value="en">🇺🇸 English</SelectItem>
                      <SelectItem value="pt">🇧🇷 Português</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="timezone">Zona Horaria</Label>
                  <Select value={timezone} onValueChange={setTimezone}>
                    <SelectTrigger id="timezone">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="America/Bogota">Bogotá (GMT-5)</SelectItem>
                      <SelectItem value="America/Mexico_City">Ciudad de México (GMT-6)</SelectItem>
                      <SelectItem value="America/Buenos_Aires">Buenos Aires (GMT-3)</SelectItem>
                      <SelectItem value="America/Lima">Lima (GMT-5)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="dateFormat">Formato de Fecha</Label>
                  <Select value={dateFormat} onValueChange={setDateFormat}>
                    <SelectTrigger id="dateFormat">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="DD/MM/YYYY">DD/MM/YYYY</SelectItem>
                      <SelectItem value="MM/DD/YYYY">MM/DD/YYYY</SelectItem>
                      <SelectItem value="YYYY-MM-DD">YYYY-MM-DD</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="timeFormat">Formato de Hora</Label>
                  <Select defaultValue="24h">
                    <SelectTrigger id="timeFormat">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="24h">24 horas</SelectItem>
                      <SelectItem value="12h">12 horas (AM/PM)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Accesibilidad */}
            <div className="bg-panel-tarjeta rounded-xl border border-panel-linea p-6">
              <h4 className="font-semibold text-white mb-4 flex items-center gap-2">
                <Eye className="w-5 h-5 text-purple-300" />
                Accesibilidad
              </h4>
              
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-white">Texto Grande</p>
                    <p className="text-sm text-panel-texto">Aumentar el tamaño del texto en el sistema</p>
                  </div>
                  <Switch defaultChecked={false} />
                </div>
                
                <Separator />
                
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-white">Alto Contraste</p>
                    <p className="text-sm text-panel-texto">Mejorar la visibilidad de elementos</p>
                  </div>
                  <Switch defaultChecked={false} />
                </div>
                
                <Separator />
                
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-white">Animaciones Reducidas</p>
                    <p className="text-sm text-panel-texto">Minimizar movimientos en la interfaz</p>
                  </div>
                  <Switch defaultChecked={false} />
                </div>
              </div>
            </div>
          </TabsContent>

          {/* TAB NOTIFICACIONES */}
          <TabsContent value="notificaciones" className="space-y-6 mt-6">
            {/* Notificaciones por Email */}
            <div className="bg-panel-tarjeta rounded-xl border border-panel-linea p-6">
              <h4 className="font-semibold text-white mb-4 flex items-center gap-2">
                <Mail className="w-5 h-5 text-panel-menta" />
                Notificaciones por Correo
              </h4>
              
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-white">Correos Electrónicos</p>
                    <p className="text-sm text-panel-texto">Recibir notificaciones por email</p>
                  </div>
                  <Switch checked={emailNotifications} onCheckedChange={setEmailNotifications} />
                </div>
                
                <Separator />
                
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-white">Recordatorios de Eventos</p>
                    <p className="text-sm text-panel-texto">Avisos sobre cursos próximos</p>
                  </div>
                  <Switch checked={eventReminders} onCheckedChange={setEventReminders} />
                </div>
                
                <Separator />
                
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-white">Certificados Disponibles</p>
                    <p className="text-sm text-panel-texto">Notificación cuando un certificado está listo</p>
                  </div>
                  <Switch checked={certificateAlerts} onCheckedChange={setCertificateAlerts} />
                </div>
              </div>
            </div>

            {/* Notificaciones Push */}
            <div className="bg-panel-tarjeta rounded-xl border border-panel-linea p-6">
              <h4 className="font-semibold text-white mb-4 flex items-center gap-2">
                <Bell className="w-5 h-5 text-panel-menta" />
                Notificaciones Push
              </h4>
              
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-white">Notificaciones del Navegador</p>
                    <p className="text-sm text-panel-texto">Mostrar alertas en el navegador</p>
                  </div>
                  <Switch checked={pushNotifications} onCheckedChange={setPushNotifications} />
                </div>
                
                <Separator />
                
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-white">Actualizaciones del Sistema</p>
                    <p className="text-sm text-panel-texto">Novedades y mejoras en SIGRE</p>
                  </div>
                  <Switch checked={systemUpdates} onCheckedChange={setSystemUpdates} />
                </div>
              </div>
            </div>

            {/* Marketing */}
            <div className="bg-panel-tarjeta rounded-xl border border-panel-linea p-6">
              <h4 className="font-semibold text-white mb-4 flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-panel-menta" />
                Marketing y Comunicaciones
              </h4>
              
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-white">Correos Promocionales</p>
                    <p className="text-sm text-panel-texto">Ofertas y nuevos cursos disponibles</p>
                  </div>
                  <Switch checked={marketingEmails} onCheckedChange={setMarketingEmails} />
                </div>
              </div>
            </div>
          </TabsContent>

          {/* TAB PRIVACIDAD */}
          <TabsContent value="privacidad" className="space-y-6 mt-6">
            {/* Visibilidad del Perfil */}
            <div className="bg-panel-tarjeta rounded-xl border border-panel-linea p-6">
              <h4 className="font-semibold text-white mb-4 flex items-center gap-2">
                <Shield className="w-5 h-5 text-red-300" />
                Visibilidad del Perfil
              </h4>
              
              <div className="space-y-4">
                <div>
                  <Label htmlFor="profileVisibility">Visibilidad</Label>
                  <Select value={profileVisibility} onValueChange={setProfileVisibility}>
                    <SelectTrigger id="profileVisibility">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="public">Público - Todos pueden ver mi perfil</SelectItem>
                      <SelectItem value="private">Privado - Solo yo veo mi perfil</SelectItem>
                      <SelectItem value="instructors">Instructores - Solo instructores y admin</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-white">Mostrar Email</p>
                    <p className="text-sm text-panel-texto">Visible en tu perfil público</p>
                  </div>
                  <Switch checked={showEmail} onCheckedChange={setShowEmail} />
                </div>
                
                <Separator />
                
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-white">Mostrar Teléfono</p>
                    <p className="text-sm text-panel-texto">Visible en tu perfil público</p>
                  </div>
                  <Switch checked={showPhone} onCheckedChange={setShowPhone} />
                </div>
              </div>
            </div>

            {/* Datos y Privacidad */}
            <div className="bg-panel-tarjeta rounded-xl border border-panel-linea p-6">
              <h4 className="font-semibold text-white mb-4 flex items-center gap-2">
                <Database className="w-5 h-5 text-red-300" />
                Datos y Privacidad
              </h4>
              
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-white">Recopilación de Datos</p>
                    <p className="text-sm text-panel-texto">Permitir análisis para mejorar el servicio</p>
                  </div>
                  <Switch checked={allowDataCollection} onCheckedChange={setAllowDataCollection} />
                </div>
                
                <Separator />
                
                <div className="space-y-2">
                  <Button variant="outline" className="w-full justify-start">
                    <Database className="w-4 h-4 mr-2" />
                    Descargar Mis Datos
                  </Button>
                  <p className="text-xs text-panel-texto">
                    Solicita una copia de toda tu información almacenada
                  </p>
                </div>
              </div>
            </div>

            {/* Zona de Peligro */}
            <div className="bg-red-400/10 rounded-xl border border-red-400/40 p-6">
              <h4 className="font-semibold text-red-200 mb-4 flex items-center gap-2">
                <Shield className="w-5 h-5 text-red-300" />
                Zona de Peligro
              </h4>
              
              <div className="space-y-3">
                <Button variant="outline" className="w-full justify-start text-red-300 hover:text-red-300 hover:bg-red-400/20 border-red-400/40">
                  Eliminar Mi Cuenta
                </Button>
                <p className="text-xs text-red-300">
                  ⚠️ Esta acción es permanente e irreversible. Todos tus datos serán eliminados.
                </p>
              </div>
            </div>
          </TabsContent>
        </Tabs>

        {/* Footer con Información del Sistema */}
        <div className="bg-white/5 rounded-lg p-4 border border-panel-linea">
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-panel-texto mt-0.5" />
            <div className="flex-1">
              <p className="font-semibold text-white">Sistema SIGRE v1.1</p>
              <p className="text-sm text-panel-texto">
                ECM Training Center • Última actualización: 19 Oct 2026
              </p>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex justify-between items-center pt-4 border-t">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button 
            className="bg-panel-linea text-white hover:bg-panel-linea/80"
            onClick={handleSaveSettings}
          >
            Guardar Cambios
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

import { useState, type FormEvent } from "react";
import { ChevronDown, LogOut, Menu, Search, Settings, User } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { UserProfileDialog } from "./UserProfileDialog";
import { SettingsDialog } from "./SettingsDialog";
import logoECM from "figma:asset/7c493e705c8937b276f08841602854180eaa99e0.png";
import type { SessionUser } from "../lib/roles";

interface HeaderProps {
  onLogout?: () => void;
  user: SessionUser;
  menuAbierto: boolean;
  onAlternarMenu: () => void;
  onBuscar: (texto: string) => void;
}

const TITULO_PANEL: Record<SessionUser["role"], string> = {
  participante: "Panel del participante",
  instructor: "Panel del instructor",
  administrador: "Panel de administración",
};

export function Header({ onLogout, user, menuAbierto, onAlternarMenu, onBuscar }: HeaderProps) {
  const [busqueda, setBusqueda] = useState("");
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const handleLogout = () => {
    if (onLogout) {
      onLogout();
    }
  };

  const handleBuscar = (e: FormEvent) => {
    e.preventDefault();
    onBuscar(busqueda.trim());
    setBusqueda("");
  };

  return (
    <header className="bg-panel-tarjeta text-white px-4 sm:px-6 py-4">
      <div className="flex items-center gap-x-4 gap-y-3 flex-wrap">
        <button
          type="button"
          onClick={onAlternarMenu}
          aria-label={menuAbierto ? "Contraer menú" : "Abrir menú"}
          aria-expanded={menuAbierto}
          className="p-2 rounded hover:bg-white/10"
        >
          <Menu className="w-6 h-6" />
        </button>
        <img src={logoECM} alt="ECM Training Center" className="w-12 h-12 object-contain" />
        <span className="text-3xl sm:text-4xl font-extralight tracking-wider">SIGRE</span>

        <form
          role="search"
          onSubmit={handleBuscar}
          className="relative order-last w-full md:order-none md:w-72 md:ml-8"
        >
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none" />
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            aria-label="Buscar cursos"
            placeholder="Buscar cursos…"
            className="w-full rounded-full border-2 border-panel-linea bg-transparent py-2 pl-11 pr-4 text-sm placeholder:text-panel-texto focus:outline-none focus:border-panel-menta"
          />
        </form>

        <div className="flex items-center gap-4 ml-auto">
          <span className="hidden lg:inline text-xl font-light uppercase tracking-wide">{TITULO_PANEL[user.role]}</span>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={`Cuenta de ${user.nombre}`}
                className="flex items-center gap-1 rounded-full p-1 hover:bg-white/10"
              >
                <span className="w-9 h-9 bg-gradient-to-br from-panel-cian to-panel-menta rounded-full flex items-center justify-center">
                  <User className="w-5 h-5 text-panel-tinta" />
                </span>
                <ChevronDown className="w-4 h-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuItem onClick={() => setIsProfileOpen(true)}>
                <User className="w-4 h-4 mr-2" />
                Mi Perfil
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setIsSettingsOpen(true)}>
                <Settings className="w-4 h-4 mr-2" />
                Configuración
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem 
                className="text-red-300 focus:text-red-300"
                onClick={handleLogout}
              >
                <LogOut className="w-4 h-4 mr-2" />
                Cerrar Sesión
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* User Profile Dialog */}
      <UserProfileDialog 
        user={user}
        open={isProfileOpen}
        onOpenChange={setIsProfileOpen}
      />

      {/* Settings Dialog */}
      <SettingsDialog 
        open={isSettingsOpen}
        onOpenChange={setIsSettingsOpen}
      />
    </header>
  );
}

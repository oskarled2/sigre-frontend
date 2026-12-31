import { Award, BarChart3, CalendarDays, ClipboardList, FileCheck, GraduationCap, Home, User, Users, Video, type LucideIcon } from "lucide-react";
import { cn } from "./ui/utils";
import { navItemsFor, ROLE_LABEL, type NavId, type SessionUser } from "../lib/roles";

interface NavigationProps {
  user: SessionUser;
  activeItem: NavId;
  /** En escritorio: menú ancho o solo iconos. En celular: visible u oculto. */
  abierto: boolean;
  onItemClick: (itemId: NavId) => void;
  onCerrar: () => void;
}

const ICONOS: Record<NavId, LucideIcon> = {
  inicio: Home,
  eventos: CalendarDays,
  clases: Video,
  preinscripciones: ClipboardList,
  documentos: FileCheck,
  participantes: Users,
  instructores: GraduationCap,
  certificados: Award,
  reportes: BarChart3,
};

const enTitulo = (t: string) => t.charAt(0) + t.slice(1).toLowerCase();

export function Navigation({ user, activeItem, abierto, onItemClick, onCerrar }: NavigationProps) {
  return (
    <>
      {abierto && <div className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={onCerrar} />}
      <aside
        className={cn(
          "bg-gradient-to-b from-panel-cian to-panel-menta text-panel-tinta shrink-0",
          "fixed inset-y-0 left-0 z-40 w-64 overflow-y-auto lg:static lg:z-auto lg:overflow-visible",
          abierto ? "lg:w-64" : "hidden lg:block lg:w-20",
        )}
      >
        <div className="lg:sticky lg:top-0 py-8">
          <div className={cn("flex items-center gap-4 px-6 mb-8", !abierto && "lg:justify-center lg:px-0")}>
            <div className="w-12 h-12 shrink-0 rounded-full bg-panel-tinta flex items-center justify-center">
              <User className="w-6 h-6 text-panel-menta" />
            </div>
            <div className={cn("min-w-0", !abierto && "lg:hidden")}>
              <p className="font-semibold leading-tight">{user.nombre}</p>
              <p className="text-sm">{ROLE_LABEL[user.role]}</p>
            </div>
          </div>

          <nav aria-label="Menú principal">
            <ul>
              {navItemsFor(user.role).map((item) => {
                const Icono = ICONOS[item.id];
                const activo = activeItem === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      aria-current={activo ? "page" : undefined}
                      title={abierto ? undefined : enTitulo(item.label)}
                      onClick={() => onItemClick(item.id)}
                      className={cn(
                        "w-full flex items-center gap-5 px-7 py-4 text-left transition-colors",
                        "focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-panel-tinta",
                        !abierto && "lg:justify-center lg:px-0",
                        activo ? "bg-panel-tinta text-white font-semibold" : "hover:bg-panel-tinta/15",
                      )}
                    >
                      <Icono className="w-6 h-6 shrink-0" strokeWidth={1.75} />
                      <span className={cn(!abierto && "lg:sr-only")}>{enTitulo(item.label)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </aside>
    </>
  );
}

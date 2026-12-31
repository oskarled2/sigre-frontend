import { useCallback, useEffect, useRef, useState } from "react";
import { Header } from "./components/Header";
import { Navigation } from "./components/Navigation";
import { EventManagement } from "./components/EventManagement";
import { GestionCertificados } from "./components/GestionCertificados";
import { ClasesVirtuales } from "./components/ClasesVirtuales";
import { MisCertificados } from "./components/MisCertificados";
import { ParticipantManagement } from "./components/ParticipantManagement";
import { InstructorManagement } from "./components/InstructorManagement";
import { GestionCuentas } from "./components/GestionCuentas";
import { CambiarClave } from "./components/CambiarClave";
import { ReportsManagement } from "./components/ReportsManagement";
import { AllNewsView } from "./components/AllNewsView";
import { HomeView } from "./components/HomeView";
import { LoginScreen } from "./components/LoginScreen";
import { Preinscripcion } from "./components/Preinscripcion";
import { GestionDocumentos } from "./components/GestionDocumentos";
import { GestionPreinscripciones } from "./components/GestionPreinscripciones";
import { Toaster } from "./components/ui/sonner";
import { toast } from "sonner@2.0.3";
import { canAccess, type NavId, type SessionUser, type UserRole } from "./lib/roles";
import type { CursoEvento, CursoEventoRequest, Inscripcion } from "./models/curso";
import type { DisenoDiploma } from "./models/diploma";
import { cursoDelEnlace } from "./models/preinscripcion";
import { cursosService } from "./services/cursosService";
import { alVencerSesion, usaBackend } from "./services/http";
import { cerrarSesion, recuperarSesion } from "./services/sesion";

/** Pantallas que todavía muestran datos de ejemplo aunque haya backend. */
const SIN_CONECTAR: Record<UserRole, NavId[]> = {
  participante: ["clases"],
  instructor: ["clases"],
  administrador: ["clases", "reportes"],
};

export default function App() {
  const [user, setUser] = useState<SessionUser | null>(() => (usaBackend ? recuperarSesion() : null));
  const [vencida, setVencida] = useState(false);
  const sesionActual = useRef(user);
  sesionActual.current = user;
  // Enlace público de inscripción (?inscripcion): se atiende sin iniciar sesión
  const [enlace, setEnlace] = useState(() => cursoDelEnlace(window.location.search));
  const [activeNavItem, setActiveNavItem] = useState<NavId>("inicio");
  const [showAllNews, setShowAllNews] = useState(false);
  const [menuAbierto, setMenuAbierto] = useState(() => window.innerWidth >= 1024);
  // "vez" cambia en cada búsqueda para que la pantalla de cursos la aplique aunque ya esté abierta.
  const [busqueda, setBusqueda] = useState({ texto: "", vez: 0 });

  // Estado compartido: así un curso creado o una inscripción se ven en todas las pantallas.
  const [cursos, setCursos] = useState<CursoEvento[]>([]);
  const [misInscripciones, setMisInscripciones] = useState<Inscripcion[]>([]);
  const [cargando, setCargando] = useState(false);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);

  const cargarDatos = useCallback(async (sesion: SessionUser) => {
    setCargando(true);
    setErrorCarga(null);
    try {
      const [listaCursos, inscripciones] = await Promise.all([
        cursosService.listarCursos(),
        sesion.role === "participante" ? cursosService.inscripcionesDeUsuario(sesion.idUsuario) : Promise.resolve([]),
      ]);
      // Si mientras tanto salió o entró otra persona, estos datos ya no son suyos
      if (sesionActual.current !== sesion) return;
      setCursos(listaCursos);
      setMisInscripciones(inscripciones);
    } catch (e) {
      if (sesionActual.current === sesion) {
        setErrorCarga(e instanceof Error ? e.message : "No se pudieron cargar los datos");
      }
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    if (user && !user.debeCambiarClave) cargarDatos(user);
  }, [user, cargarDatos]);

  useEffect(() => {
    const alVolver = () => setEnlace(cursoDelEnlace(window.location.search));
    window.addEventListener("popstate", alVolver);
    return () => window.removeEventListener("popstate", alVolver);
  }, []);

  const irA = (consulta: string) => {
    window.history.pushState(null, "", window.location.pathname + consulta);
    setEnlace(cursoDelEnlace(consulta));
    window.scrollTo(0, 0);
  };

  const handleLogin = (sessionUser: SessionUser) => {
    setUser(sessionUser);
    setVencida(false);
    setActiveNavItem("inicio");
  };

  const handleLogout = useCallback(() => {
    if (usaBackend) cerrarSesion();
    setUser(null);
    setActiveNavItem("inicio");
    setShowAllNews(false);
    setCursos([]);
    setMisInscripciones([]);
    setErrorCarga(null);
  }, []);

  useEffect(
    () =>
      alVencerSesion(() => {
        handleLogout();
        setVencida(true);
      }),
    [handleLogout],
  );

  const handleNavigate = (id: NavId) => {
    setShowAllNews(false);
    setActiveNavItem(id);
    setBusqueda((b) => ({ texto: "", vez: b.vez }));
    if (window.innerWidth < 1024) setMenuAbierto(false);
  };

  const handleBuscar = (texto: string) => {
    handleNavigate("eventos");
    setBusqueda((b) => ({ texto, vez: b.vez + 1 }));
  };

  const handleCrearCurso = async (datos: CursoEventoRequest): Promise<boolean> => {
    try {
      const creado = await cursosService.crearCurso(datos);
      setCursos((prev) => [...prev, creado]);
      toast.success("Curso creado", { description: `${creado.nombreCurso} quedó programado` });
      return true;
    } catch (e) {
      toast.error("No se pudo crear el curso", { description: e instanceof Error ? e.message : undefined });
      return false;
    }
  };

  const handleInscribirse = async (idCurso: number) => {
    if (!user) return;
    try {
      const inscripcion = await cursosService.inscribir(idCurso, user.idUsuario);
      toast.success("Inscripción registrada", {
        description: `Quedaste inscrito en ${inscripcion.nombreCurso}. Estado: pendiente de pago.`,
      });
    } catch (e) {
      toast.error("No fue posible inscribirse", { description: e instanceof Error ? e.message : undefined });
    }
    await cargarDatos(user); // refresca cupos e inscripciones con lo que diga el servidor
  };

  const handleCancelarInscripcion = async (idInscripcion: number) => {
    if (!user) return;
    try {
      await cursosService.cancelarInscripcion(idInscripcion);
      toast.success("Inscripción cancelada", { description: "Se liberó tu cupo" });
    } catch (e) {
      toast.error("No fue posible cancelar", { description: e instanceof Error ? e.message : undefined });
    }
    await cargarDatos(user);
  };

  const handleCambiarDiseno = async (idCurso: number, diseno: DisenoDiploma) => {
    try {
      const actualizado = await cursosService.cambiarDisenoDiploma(idCurso, diseno);
      setCursos((prev) => prev.map((c) => (c.id === idCurso ? actualizado : c)));
      toast.success("Diseño del diploma actualizado");
    } catch (e) {
      toast.error("No se pudo cambiar el diseño", { description: e instanceof Error ? e.message : undefined });
    }
  };

  if (enlace !== null) {
    return (
      <>
        <Preinscripcion curso={enlace} onSalir={() => irA("")} />
        <Toaster />
      </>
    );
  }

  if (!user) {
    return (
      <>
        <LoginScreen onLogin={handleLogin} onInscribirse={() => irA("?inscripcion")} sesionVencida={vencida} />
        <Toaster />
      </>
    );
  }

  if (user.debeCambiarClave) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-panel-fondo p-4">
        <div className="w-full max-w-md bg-panel-tarjeta border border-panel-linea rounded-xl p-6 sm:p-8 space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-white">Crea tu contraseña</h1>
            <p className="mt-2 text-panel-texto">
              Hola, {user.nombre}. Entraste con una contraseña temporal; cámbiala por una que solo tú conozcas.
            </p>
          </div>
          <CambiarClave
            esTemporal
            onCambiada={(actualizado) => {
              handleLogin(actualizado);
              toast.success("Contraseña cambiada");
            }}
          />
          <button className="text-sm text-panel-menta hover:text-white" onClick={handleLogout}>
            Salir
          </button>
        </div>
        <Toaster />
      </main>
    );
  }

  // Si por algún motivo la pestaña activa no corresponde al rol, se vuelve a Inicio.
  const current: NavId = canAccess(user.role, activeNavItem) ? activeNavItem : "inicio";

  const renderContent = () => {
    if (showAllNews) {
      return <AllNewsView onBack={() => setShowAllNews(false)} />;
    }

    switch (current) {
      case "eventos":
        return (
          <EventManagement
            key={busqueda.vez}
            busquedaInicial={busqueda.texto}
            user={user}
            cursos={cursos}
            misInscripciones={misInscripciones}
            onCrearCurso={handleCrearCurso}
            onInscribirse={handleInscribirse}
            onCancelarInscripcion={handleCancelarInscripcion}
            onCambiarDiseno={handleCambiarDiseno}
          />
        );
      case "clases":
        return (
          <ClasesVirtuales
            user={user}
            cursos={cursos}
            misInscripciones={misInscripciones}
            onVerCursos={() => handleNavigate("eventos")}
          />
        );
      case "participantes":
        return <ParticipantManagement user={user} cursos={cursos} />;
      case "preinscripciones":
        return <GestionPreinscripciones cursos={cursos} onAprobada={() => cargarDatos(user)} />;
      case "documentos":
        return <GestionDocumentos role={user.role} />;
      case "instructores":
        return usaBackend ? <GestionCuentas key="instructores" rol="INSTRUCTOR" /> : <InstructorManagement />;
      case "certificados":
        return user.role === "participante" ? <MisCertificados user={user} /> : <GestionCertificados user={user} />;
      case "reportes":
        return <ReportsManagement />;
      case "inicio":
      default:
        return (
          <HomeView
            user={user}
            cursos={cursos}
            misInscripciones={misInscripciones}
            onNavigate={handleNavigate}
            onViewAllNews={() => setShowAllNews(true)}
            onCrearCurso={handleCrearCurso}
            onInscribirse={handleInscribirse}
            onCancelarInscripcion={handleCancelarInscripcion}
            onCambiarDiseno={handleCambiarDiseno}
          />
        );
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-panel-tarjeta">
      <Header
        onLogout={handleLogout}
        user={user}
        menuAbierto={menuAbierto}
        onAlternarMenu={() => setMenuAbierto((v) => !v)}
        onBuscar={handleBuscar}
      />
      <div className="flex flex-1">
        <Navigation
          user={user}
          activeItem={current}
          abierto={menuAbierto}
          onItemClick={handleNavigate}
          onCerrar={() => setMenuAbierto(false)}
        />
        <main className="flex-1 min-w-0 bg-panel-fondo">
          {!usaBackend && (
            <div className="bg-amber-400/10 border-b border-amber-400/40 px-4 py-2 text-center text-sm text-amber-200">
              Modo demostración: los datos son de prueba y se reinician al recargar la página.
            </div>
          )}
          {usaBackend && !showAllNews && SIN_CONECTAR[user.role].includes(current) && (
            <div className="bg-amber-400/10 border-b border-amber-400/40 px-4 py-2 text-center text-sm text-amber-200">
              Esta pantalla todavía no está conectada al servidor: lo que muestra es de ejemplo y no se guarda.
            </div>
          )}
          {errorCarga && (
            <div role="alert" className="bg-red-400/10 border-b border-red-400/40 px-4 py-3 text-center text-sm text-red-200">
              {errorCarga}{" "}
              <button className="font-semibold underline" onClick={() => cargarDatos(user)}>
                Reintentar
              </button>
            </div>
          )}
          {cargando && cursos.length === 0 ? (
            <p className="p-10 text-center">Cargando información…</p>
          ) : (
            renderContent()
          )}
        </main>
      </div>
      <Toaster />
    </div>
  );
}

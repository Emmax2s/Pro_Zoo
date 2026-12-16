import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Outlet, Link, useLocation, Navigate } from "react-router";
import { LayoutDashboard, Users, PawPrint, LogOut, Building2, ChevronDown, Home, FileText, Menu, X } from "lucide-react";
import { useZoo } from "../../context/ZooContext";
import { useAuth } from "../../context/AuthContext";
import logoZoomat from "../../../assets/logo-zoomat.png";
import { initGlobalScrollReveal } from "../../components/ui/RevealOnScroll";
import { scrollToTopInstant } from "../../utils/scrollToTop";

export function AdminLayout() {
  const location = useLocation();
  const mainRef = useRef<HTMLElement | null>(null);
  const { user: authUser, loading: authLoading, logout } = useAuth();
  const { currentUser, setCurrentUser, users, enclosures } = useZoo();
  const [showUserPicker, setShowUserPicker] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useLayoutEffect(() => {
    scrollToTopInstant(mainRef.current);
  }, [location.pathname]);

  useEffect(() => {
    setMobileNavOpen(false);
    const timer = setTimeout(() => {
      initGlobalScrollReveal();
    }, 60);
    return () => clearTimeout(timer);
  }, [location.pathname]);

  useEffect(() => {
    if (authUser) {
      const encIds =
        authUser.enclosureIds && authUser.enclosureIds.length > 0
          ? authUser.enclosureIds
          : authUser.enclosureId
          ? authUser.enclosureId.split(",").map((s) => s.trim()).filter(Boolean)
          : [];

      setCurrentUser({
        id: authUser.id,
        name: authUser.name,
        email: authUser.email,
        role: authUser.role === "enclosure_admin" ? "enclosure_admin" : "superadmin",
        enclosureId: authUser.enclosureId,
        enclosureIds: encIds,
        status: authUser.isActive ? "Activo" : "Inactivo",
      });
    }
  }, [authUser, setCurrentUser]);

  if (authLoading) {
    return (
      <div className="min-h-screen grid place-items-center bg-[#faf8f2] text-[#2b1810] font-bold">
        Cargando sesión...
      </div>
    );
  }
  if (!authUser) return <Navigate to="/login" state={{ from: location.pathname }} replace />;

  const isSuperAdmin = currentUser.role === "superadmin";

  if (!isSuperAdmin && location.pathname !== "/admin/animales") {
    return <Navigate to="/admin/animales" replace />;
  }

  const userEnclosureIds =
    currentUser.enclosureIds && currentUser.enclosureIds.length > 0
      ? currentUser.enclosureIds
      : currentUser.enclosureId
      ? currentUser.enclosureId.split(",").map((s) => s.trim()).filter(Boolean)
      : [];
  const myEnclosures = enclosures.filter((e) => userEnclosureIds.includes(e.id));
  const myEnclosure = myEnclosures[0] || null;

  const superAdminMenu = [
    { path: "/admin", icon: LayoutDashboard, label: "Dashboard" },
    { path: "/admin/inicio", icon: Home, label: "Inicio / Carrusel" },
    { path: "/admin/recintos", icon: Building2, label: "Recintos" },
    { path: "/admin/animales", icon: PawPrint, label: "Especies" },
    { path: "/admin/usuarios", icon: Users, label: "Administradores" },
    { path: "/admin/documentos", icon: FileText, label: "Transparencia, PDFs y Sexenio" },
  ];

  const enclosureAdminMenu = [
    { path: "/admin/animales", icon: PawPrint, label: "Mis Especies" },
  ];

  const menuItems = isSuperAdmin ? superAdminMenu : enclosureAdminMenu;

  return (
    <div className="min-h-screen bg-[#faf8f2] flex flex-col md:flex-row text-stone-900">
      {/* Cabecera móvil coherente con madera rústica ZooMAT */}
      <header className="md:hidden sticky top-0 z-40 wood-texture-bg text-white border-b-4 border-[#2b1706] px-4 py-3 flex items-center justify-between shadow-lg">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src={logoZoomat}
            alt="Logo Oficial ZooMAT"
            className="w-9 h-9 rounded-full object-contain bg-white p-0.5 border-2 border-amber-400 shrink-0"
          />
          <div className="min-w-0">
            <h2 className="font-adventure text-base font-black text-white leading-tight truncate">ZooMAT</h2>
            <p className="text-amber-300 text-[10px] font-bold uppercase tracking-wider truncate">
              {isSuperAdmin ? "Super Administrador" : myEnclosure?.name || "Panel de Control"}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileNavOpen((v) => !v)}
          className="p-2 rounded-xl bg-black/35 border border-amber-400/40 text-amber-200 cursor-pointer"
          aria-label={mobileNavOpen ? "Cerrar menú" : "Abrir menú"}
        >
          {mobileNavOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </header>

      {/* Sidebar Madera Rústica + Selva */}
      <aside
        className={`${
          mobileNavOpen ? "flex" : "hidden"
        } md:flex w-full md:fixed md:inset-y-0 md:left-0 md:z-40 md:h-screen md:w-72 wood-texture-dark text-white flex-col border-r-4 border-[#2b1706] shadow-2xl`}
      >
        {/* Brand */}
        <div className="hidden md:flex p-5 border-b-2 border-amber-900/50 wood-texture-bg items-center gap-3.5">
          <img
            src={logoZoomat}
            alt="Logo Oficial ZooMAT"
            className="w-12 h-12 rounded-full object-contain bg-white p-1 shadow-md border-2 border-amber-400 shrink-0"
          />
          <div>
            <h2 className="font-adventure text-2xl font-black tracking-tight text-white leading-tight">ZooMAT</h2>
            <p className="text-amber-300 text-[11px] font-black uppercase tracking-wider mt-0.5">Panel de Control</p>
          </div>
        </div>

        {/* Recintos asignados (Admin de recinto) */}
        {!isSuperAdmin && myEnclosures.length > 0 && (
          <div className="mx-4 mt-4 space-y-2">
            <p className="text-[10px] text-amber-300 font-bold uppercase tracking-wider px-1">
              Recintos Asignados ({myEnclosures.length} de 3):
            </p>
            {myEnclosures.map((enc) => (
              <div
                key={enc.id}
                className={`${enc.color} rounded-2xl p-3 flex items-center gap-3 shadow-md border border-white/25`}
              >
                <span className="text-2xl">{enc.icon}</span>
                <div className="min-w-0">
                  <p className="text-white font-black text-sm leading-tight truncate">{enc.name}</p>
                  <p className="text-white/85 text-[10px] font-bold uppercase tracking-wider">Recinto asignado</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Nav */}
        <nav className="flex-1 px-4 py-5 space-y-2 overflow-y-auto">
          {menuItems.map((item) => {
            const isActive =
              item.path === "/admin"
                ? location.pathname === "/admin"
                : location.pathname.startsWith(item.path);
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-2xl transition-all text-sm font-bold ${
                  isActive
                    ? "bg-emerald-800 text-amber-200 shadow-md border-2 border-amber-400/70"
                    : "text-amber-100/85 hover:bg-white/10 hover:text-amber-200 border border-transparent"
                }`}
              >
                <Icon size={19} className={isActive ? "text-amber-300 shrink-0" : "text-amber-400/80 shrink-0"} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* User switcher & Footer */}
        <div className="p-4 border-t border-amber-900/50 bg-black/25 space-y-2.5">
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                if (authUser?.role === "superadmin") {
                  setShowUserPicker((v) => !v);
                }
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl bg-black/35 border border-amber-600/40 text-left transition-colors ${
                authUser?.role === "superadmin" ? "hover:bg-black/55 cursor-pointer" : "cursor-default"
              }`}
            >
              <div className="w-9 h-9 rounded-full bg-amber-400 text-[#2b1810] flex items-center justify-center font-black text-sm flex-shrink-0 shadow-sm">
                {currentUser.name.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white text-sm font-bold truncate">{currentUser.name}</p>
                <p className="text-amber-300 text-[11px] font-semibold truncate">
                  {isSuperAdmin
                    ? "Super Administrador"
                    : myEnclosures.length > 0
                    ? `Admin — ${myEnclosures.map((e) => e.name).join(", ")}`
                    : `Admin — ${myEnclosure?.name ?? "Sin recinto"}`}
                </p>
              </div>
              {authUser?.role === "superadmin" && (
                <ChevronDown size={17} className={`text-amber-300 transition-transform flex-shrink-0 ${showUserPicker ? "rotate-180" : ""}`} />
              )}
            </button>

            {showUserPicker && (
              <div className="absolute bottom-full left-0 right-0 mb-2 bg-[#fffdf9] rounded-2xl shadow-2xl border-2 border-[#dccab0] overflow-hidden z-50 max-h-60 overflow-y-auto">
                <p className="px-4 py-2.5 text-[11px] font-black text-[#2b1810] uppercase tracking-wider bg-[#f6f1e4] border-b border-[#dccab0]">
                  Seleccionar usuario
                </p>
                {users.map((u) => {
                  const uEncIds =
                    u.enclosureIds && u.enclosureIds.length > 0
                      ? u.enclosureIds
                      : u.enclosureId
                      ? u.enclosureId.split(",").map((s) => s.trim()).filter(Boolean)
                      : [];
                  const uEncs = enclosures.filter((e) => uEncIds.includes(e.id));
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => {
                        setCurrentUser(u);
                        setShowUserPicker(false);
                      }}
                      className={`w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-amber-50 transition-colors border-b border-stone-100 cursor-pointer ${
                        currentUser.id === u.id ? "bg-emerald-50 font-bold" : ""
                      }`}
                    >
                      <div className="w-8 h-8 rounded-full bg-emerald-800 text-amber-200 flex items-center justify-center font-black text-xs flex-shrink-0">
                        {u.name.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-stone-900 truncate">{u.name}</p>
                        <p className="text-[11px] text-emerald-800 font-semibold truncate">
                          {u.role === "superadmin"
                            ? "Super Admin"
                            : uEncs.length > 0
                            ? uEncs.map((e) => `${e.icon || ""} ${e.name}`).join(", ")
                            : "Sin recinto"}
                        </p>
                      </div>
                      {currentUser.id === u.id && <span className="ml-auto w-2 h-2 rounded-full bg-emerald-700 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <Link
            to="/"
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-amber-100 hover:bg-white/10 hover:text-amber-300 transition-colors text-sm font-bold"
          >
            <LogOut size={18} />
            <span>Volver al Sitio Público</span>
          </Link>
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-rose-200 hover:bg-rose-950/80 hover:text-white transition-colors text-sm font-bold cursor-pointer"
          >
            <LogOut size={18} />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      {/* Main */}
      <main
        ref={mainRef}
        className="min-h-screen flex-1 min-w-0 overflow-y-auto p-4 sm:p-6 md:ml-72 md:p-8"
        style={{
          backgroundImage: "radial-gradient(rgba(133, 77, 14, 0.1) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      >
        <Outlet />
      </main>
    </div>
  );
}

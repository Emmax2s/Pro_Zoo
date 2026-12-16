import { FormEvent, useLayoutEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { ArrowLeft, Lock, TreePine } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { PublicChatButton } from "../components/PublicChatButton";
import { scrollToTopInstant } from "../utils/scrollToTop";
import logoZoomat from "../../assets/logo-zoomat.png";

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useLayoutEffect(() => {
    scrollToTopInstant();
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await login(username, password);
      navigate((location.state as { from?: string } | null)?.from || "/admin", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo iniciar sesión.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main
      className="min-h-screen bg-[#faf8f2] flex flex-col items-center justify-center p-4 relative"
      style={{
        backgroundImage: "radial-gradient(rgba(133, 77, 14, 0.14) 1px, transparent 1px)",
        backgroundSize: "28px 28px",
      }}
    >
      <div className="w-full max-w-md bg-[#fffdf9] rounded-3xl shadow-2xl border-2 border-[#dccab0] overflow-hidden">
        <div className="wood-texture-bg px-6 py-5 border-b-4 border-[#2b1706] flex items-center gap-4">
          <img
            src={logoZoomat}
            alt="Logo Oficial ZooMAT"
            className="w-14 h-14 rounded-full object-contain bg-white p-1 border-2 border-amber-400 shadow-md shrink-0"
          />
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-amber-300">
              <TreePine className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              <span>ZooMAT • Panel de Control</span>
            </p>
            <h1 className="font-adventure text-xl sm:text-2xl font-extrabold text-white leading-tight">
              Acceso Administrativo
            </h1>
          </div>
        </div>

        <form onSubmit={submit} className="p-6 sm:p-8 space-y-5">
          <p className="text-sm text-stone-600 font-medium">
            Ingresa con tu usuario o correo institucional y contraseña.
          </p>

          {error && (
            <p role="alert" className="rounded-xl bg-red-50 border border-red-200 text-red-700 p-3 text-sm font-semibold">
              {error}
            </p>
          )}

          <div className="space-y-3.5">
            <div>
              <label className="block text-xs font-black text-[#2b1810] uppercase tracking-wider mb-1.5">
                Usuario o correo
              </label>
              <input
                required
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="usuario@zoomat.mx"
                className="w-full border-2 border-[#dccab0] bg-[#fcfaf5] focus:bg-white rounded-xl px-4 py-3 text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-600 focus:border-amber-700 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-black text-[#2b1810] uppercase tracking-wider mb-1.5">
                Contraseña
              </label>
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••"
                className="w-full border-2 border-[#dccab0] bg-[#fcfaf5] focus:bg-white rounded-xl px-4 py-3 text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-600 focus:border-amber-700 transition-colors"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl wood-texture-bg text-amber-200 hover:text-white border-2 border-amber-600 py-3.5 font-adventure text-base font-bold disabled:opacity-60 transition-all cursor-pointer shadow-lg wood-button-shadow flex items-center justify-center gap-2"
          >
            <Lock className="w-4 h-4 text-amber-300" />
            <span>{busy ? "Entrando..." : "Entrar al Panel"}</span>
          </button>

          <div className="flex items-center justify-between pt-2 text-xs font-bold border-t border-[#e8dcc8]">
            <Link to="/" className="inline-flex items-center gap-1.5 text-stone-600 hover:text-[#2b1810]">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Volver al sitio</span>
            </Link>
            <Link to="/recuperar-cuenta" className="text-emerald-800 hover:underline">
              ¿Olvidaste tu contraseña?
            </Link>
          </div>
        </form>
      </div>
      <PublicChatButton />
    </main>
  );
}

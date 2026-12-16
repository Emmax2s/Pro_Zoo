import { FormEvent, useLayoutEffect, useState } from "react";
import { Eye, EyeOff, KeyRound, ArrowLeft } from "lucide-react";
import { Link, useSearchParams } from "react-router";
import { PublicChatButton } from "../components/PublicChatButton";
import { scrollToTopInstant } from "../utils/scrollToTop";
import logoZoomat from "../../assets/logo-zoomat.png";

const API_BASE_URL = ((import.meta.env.VITE_API_BASE_URL as string | undefined) || "").replace(/\/$/, "");

export function PasswordRecovery() {
  const [params] = useSearchParams();
  const resetToken = params.get("token") || "";
  const [requested, setRequested] = useState(Boolean(resetToken));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useLayoutEffect(() => {
    scrollToTopInstant();
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setMessage("");
    setError("");
    const endpoint = requested ? "/api/admin/reset-password" : "/api/admin/forgot-password";
    const body = requested ? { token: resetToken, newPassword: password } : { email };
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) setError(data.message || "No se pudo procesar la solicitud.");
    else setMessage(data.message);
  }

  return (
    <main
      className="min-h-screen bg-[#faf8f2] flex items-center justify-center p-4"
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
            className="w-12 h-12 rounded-full object-contain bg-white p-1 border-2 border-amber-400 shadow-md shrink-0"
          />
          <div>
            <p className="text-[11px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1">
              <KeyRound className="w-3.5 h-3.5" />
              <span>Seguridad ZooMAT</span>
            </p>
            <h1 className="font-adventure text-xl sm:text-2xl font-extrabold text-white">
              {requested ? "Nueva contraseña" : "Recuperar cuenta"}
            </h1>
          </div>
        </div>

        <form onSubmit={submit} className="p-6 sm:p-8 space-y-5">
          {!requested && (
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Correo de la cuenta"
              className="w-full border-2 border-[#dccab0] bg-[#fcfaf5] focus:bg-white rounded-xl px-4 py-3 text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-600"
            />
          )}

          {requested && (
            <div className="relative">
              <input
                required
                minLength={10}
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nueva contraseña (mínimo 10 caracteres)"
                className="w-full border-2 border-[#dccab0] bg-[#fcfaf5] focus:bg-white rounded-xl px-4 py-3 pr-12 text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-600"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-500 hover:text-stone-800 p-1 cursor-pointer"
                aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          )}

          {message && <p className="rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 p-3 text-sm font-semibold">{message}</p>}
          {error && <p role="alert" className="rounded-xl bg-red-50 border border-red-200 text-red-700 p-3 text-sm font-semibold">{error}</p>}

          <button
            type="submit"
            className="w-full rounded-xl wood-texture-bg text-amber-200 hover:text-white border-2 border-amber-600 py-3.5 font-adventure text-base font-bold transition-all cursor-pointer shadow-lg wood-button-shadow"
          >
            {requested ? "Cambiar contraseña" : "Enviar enlace"}
          </button>

          <Link to="/login" className="inline-flex items-center justify-center gap-1.5 w-full text-center text-xs sm:text-sm font-bold text-emerald-800 hover:underline">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Volver al acceso</span>
          </Link>
        </form>
      </div>
      <PublicChatButton />
    </main>
  );
}

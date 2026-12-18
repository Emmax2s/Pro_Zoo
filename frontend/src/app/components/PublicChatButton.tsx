import { useState, useEffect } from "react";
import { X, ExternalLink } from "lucide-react";
import chatLauncherLogo from "../../assets/chat-launcher.jpg";

const rawChatbotUrl =
  (import.meta.env.VITE_CHATBOT_URL as string | undefined)?.trim() ||
  (import.meta.env.PROD ? "https://www.zoomat.chiapas.gob.mx/chatbot/" : "http://localhost:8000");

// Normaliza la URL para subrutas: si incluye una ruta (ej. /chatbot) y no termina en '/', se le añade '/'
// para garantizar la correcta resolución de rutas relativas dentro del iframe
const CHATBOT_URL =
  rawChatbotUrl.includes("://") && !rawChatbotUrl.endsWith("/") && rawChatbotUrl.split("/").length > 3
    ? `${rawChatbotUrl}/`
    : rawChatbotUrl;

export function PublicChatButton() {
  const [isOpen, setIsOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const [chatStatus, setChatStatus] = useState<"connecting" | "ready" | "offline">("connecting");
  const [chatRetry, setChatRetry] = useState(0);

  // Alternar apertura/cierre y marcar como abierto al menos una vez para lazy-load del iframe
  const handleToggle = () => {
    setIsOpen((prev) => {
      const next = !prev;
      if (next) setHasOpened(true);
      return next;
    });
  };

  // Cierre accesible con la tecla Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  // Escuchar mensaje 'ZOOMAT_CHAT_CLOSE' proveniente del iframe para cerrar la ventana modal
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === "ZOOMAT_CHAT_CLOSE") {
        setIsOpen(false);
      }
    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const controller = new AbortController();
    let timedOut = false;
    setChatStatus("connecting");

    const timeout = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 8000);

    fetch(CHATBOT_URL, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Chatbot responded with status ${response.status}`);
        }
        setChatStatus("ready");
      })
      .catch(() => {
        if (!controller.signal.aborted || timedOut) {
          setChatStatus("offline");
        }
      })
      .finally(() => window.clearTimeout(timeout));

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [isOpen, chatRetry]);

  return (
    <>
      {/* Fondo traslúcido para móviles al abrir el chat */}
      {isOpen && (
        <div
          className="zoomat-chat-overlay fixed inset-0 z-[990] bg-black/40 backdrop-blur-[2px] transition-opacity duration-200 sm:hidden"
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Ventana Modal / Contenedor Flotante del Asistente */}
      {hasOpened && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Ventana del Asistente Virtual ZooMAT"
          className={`zoomat-chat-modal border border-[#dbe5d9] bg-[#f7f8f5] shadow-[0_16px_48px_rgba(31,59,49,0.2)] overflow-hidden flex flex-col transition-all duration-300 ease-out origin-bottom-right ${
            isOpen
              ? "opacity-100 scale-100 translate-y-0 pointer-events-auto"
              : "opacity-0 scale-95 translate-y-4 pointer-events-none invisible"
          }`}
        >
          {/* Barra superior de control (Asistente ZooMAT, Pantalla Completa y Cerrar) */}
          <div className="flex items-center justify-between px-3.5 py-2 bg-[#203b31] text-white border-b border-[#355b4c] flex-shrink-0">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#8eaa91] animate-pulse"></span>
              <span className="text-xs sm:text-sm font-bold text-[#edf3e9] tracking-wide">
                Asistente ZooMAT
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => window.open(CHATBOT_URL, "_blank", "noopener,noreferrer")}
                title="Abrir en pantalla completa"
                aria-label="Abrir en pantalla completa"
                className="flex items-center justify-center min-w-[32px] min-h-[32px] w-8 h-8 rounded-full bg-white/10 text-white/90 hover:bg-[#dbe7d9] hover:text-[#203b31] transition-colors cursor-pointer"
              >
                <ExternalLink className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Cerrar asistente virtual"
                aria-label="Cerrar asistente virtual"
                className="flex items-center justify-center min-w-[32px] min-h-[32px] w-8 h-8 rounded-full bg-white/10 text-white/90 hover:bg-[#dbe7d9] hover:text-[#203b31] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Iframe que aloja el asistente Flask desacoplado */}
          <div className="relative flex-1 w-full h-full overflow-hidden bg-[#f7f8f5]">
            {chatStatus === "ready" ? (
              <iframe
                src={CHATBOT_URL}
                width="100%"
                height="100%"
                frameBorder="0"
                style={{ border: "none", borderRadius: "inherit" }}
                allow="microphone"
                title="Asistente Virtual ZooMAT"
                className="w-full h-full block"
              />
            ) : (
              <div
                role="status"
                className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center text-[#52645a]"
              >
                {chatStatus === "connecting" ? (
                  <>
                    <span className="h-7 w-7 animate-spin rounded-full border-2 border-[#d5e0d5] border-t-[#426b59]" />
                    <p className="text-sm font-medium">Conectando con el asistente…</p>
                  </>
                ) : (
                  <>
                    <p className="max-w-xs text-sm leading-relaxed">
                      El asistente no está disponible. Verifica que el servicio del chatbot esté iniciado e inténtalo de nuevo.
                    </p>
                    <button
                      type="button"
                      onClick={() => setChatRetry((attempt) => attempt + 1)}
                      className="rounded-lg bg-[#355b4c] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#294a3d]"
                    >
                      Reintentar
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Botón Flotante (Launcher) con el Logo Oficial del Asistente */}
      <button
        type="button"
        onClick={handleToggle}
        aria-expanded={isOpen}
        aria-label={isOpen ? "Cerrar asistente virtual" : "Abrir asistente virtual ZooMAT"}
        className="zoomat-chat-launcher fixed bottom-8 right-8 z-[1000] flex h-14 w-14 sm:h-[78px] sm:w-[78px] cursor-pointer items-center justify-center rounded-full border-2 border-[#dbe7d9] bg-[#203b31] shadow-[0_6px_20px_rgba(31,59,49,0.24)] hover:shadow-[0_10px_26px_rgba(53,91,76,0.28)] outline-none transition-all duration-300 ease-out hover:scale-[1.08] hover:-translate-y-1 active:scale-95 will-change-transform group p-0 overflow-visible"
      >
        {isOpen ? (
          <div className="flex h-full w-full items-center justify-center rounded-full bg-[#dbe7d9] text-[#203b31] shadow-inner transition-colors duration-200">
            <X className="h-7 w-7 sm:h-8 sm:w-8 transition-transform duration-200" />
          </div>
        ) : (
          <div className="relative h-full w-full rounded-full overflow-hidden bg-[#203b31]">
            <img
              src={chatLauncherLogo}
              alt="Asistente ZooMAT - ¿Quieres saber más?"
              className="h-full w-full object-cover scale-[1.05] rounded-full transition-transform duration-300 group-hover:scale-110 select-none pointer-events-none"
            />
            {/* Indicador de estado en línea */}
            <span className="absolute top-0.5 right-0.5 flex h-3.5 w-3.5 sm:h-4 sm:w-4">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#8eaa91] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3.5 w-3.5 sm:h-4 sm:w-4 bg-[#8eaa91] border-2 border-[#203b31]"></span>
            </span>
          </div>
        )}
      </button>
    </>
  );
}

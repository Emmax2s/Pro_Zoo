import { Mail, Phone, MapPin, Clock, Facebook, Instagram, TreePine } from "lucide-react";

function Tiktok({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
    </svg>
  );
}

export function Contact() {
  const contactInfo = [
    {
      icon: Phone,
      title: "Teléfono",
      details: ["(961) 614-4700", "Lun-Vie 9:00-17:00"],
      links: ["tel:+529616144700", null],
    },
    {
      icon: Mail,
      title: "Email",
      details: ["contacto@zoologico.gob.mx", "Respuesta en 24-48 horas"],
      links: ["mailto:contacto@zoologico.gob.mx", null],
    },
    {
      icon: MapPin,
      title: "Dirección",
      details: ["Calzada Cerro Hueco s/n", "Tuxtla Gutiérrez, Chiapas"],
      links: [null, null],
    },
    {
      icon: Clock,
      title: "Horario de Atención",
      details: ["Martes a Domingo: 9:00 - 17:00", "Lunes cerrado por mantenimiento"],
      links: [null, null],
    },
  ];

  return (
    <div className="min-h-screen bg-[#faf8f2] text-stone-900 pb-20">
      {/* 1. Header Banner matching photo 1 style */}
      <section className="reveal-on-scroll relative bg-[#f7f3e8] border-b-4 border-[#2b1706] py-14 md:py-20 overflow-hidden">
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage: "radial-gradient(#854d0e 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-4xl space-y-6">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-100/90 text-amber-950 text-xs sm:text-sm font-black tracking-wide uppercase shadow-xs border border-amber-300">
              <TreePine className="w-4 h-4 text-emerald-800" />
              <span>{"Zoológico Regional Miguel Álvarez del Toro"}</span>
            </div>

            <h1 className="font-adventure text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight text-stone-900 leading-[1.1] text-adventure-shadow">
              {"Contacto"}
            </h1>

            <p className="text-xl md:text-2xl text-stone-700 leading-relaxed font-semibold">
              {"Estamos aquí para ayudarte. Contáctanos para cualquier consulta."}
            </p>
          </div>
        </div>

        {/* Rustic Wood Beam */}
        <div className="wood-texture-bg h-5 sm:h-6 w-full border-t border-b-2 border-amber-950/80 shadow-md mt-10" />
      </section>

      {/* 2. Contact Details & Social */}
      <div className="reveal-on-scroll max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8 items-stretch">
          {/* Contact Cards */}
          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-6">
            {contactInfo.map((info, index) => (
              <div
                key={index}
                className="interactive-card bg-white rounded-3xl shadow-lg p-6 md:p-7 border-2 border-[#e2d5bd] hover:-translate-y-1.5 hover:shadow-xl hover:border-amber-500/40 transition-all duration-200 will-change-transform group flex items-center"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <div className="wood-texture-bg p-3.5 rounded-2xl text-amber-200 border border-amber-600 shadow-sm shrink-0 group-hover:scale-110 transition-transform duration-200">
                    <info.icon className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-adventure text-xl text-[#2b1810] mb-1">{info.title}</h3>
                    {info.details.filter(Boolean).map((detail, idx) => (
                      <p key={idx} className="text-stone-700 text-base font-medium break-words">
                        {info.links && info.links[idx] ? (
                          <a href={info.links[idx]} className="text-amber-900 font-bold hover:underline break-all">
                            {detail}
                          </a>
                        ) : (
                          detail
                        )}
                      </p>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Redes Oficiales */}
          <div className="wood-texture-bg rounded-3xl shadow-2xl p-7 md:p-8 text-amber-100 border-2 border-amber-600 hover:border-amber-500 transition-colors duration-300 flex flex-col justify-between">
            <div>
              <h3 className="font-adventure text-2xl text-amber-200 mb-2">{"Síguenos en Redes Sociales"}</h3>
              <p className="text-amber-100/90 text-sm mb-6 font-medium">
                {"Sigue las redes oficiales de ZooMAT"}
              </p>
              <div className="flex gap-4">
                <a
                  href="https://www.tiktok.com/@zoomat.oficial"
                  target="_blank"
                  rel="noopener noreferrer"
                  title="TikTok Oficial"
                  className="bg-black/40 hover:bg-black/60 p-3.5 rounded-2xl border border-amber-500/40 text-amber-200 hover:text-white transition-all duration-200 hover:scale-115 hover:-translate-y-1 active:scale-90 shadow-md will-change-transform"
                >
                  <Tiktok className="w-6 h-6" />
                </a>
                <a
                  href="https://www.facebook.com/ZoomatOficial/"
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Facebook Oficial"
                  className="bg-black/40 hover:bg-black/60 p-3.5 rounded-2xl border border-amber-500/40 text-amber-200 hover:text-white transition-all duration-200 hover:scale-115 hover:-translate-y-1 active:scale-90 shadow-md will-change-transform"
                >
                  <Facebook className="w-6 h-6" />
                </a>
                <a
                  href="https://www.instagram.com/zoomatoficial_/"
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Instagram Oficial"
                  className="bg-black/40 hover:bg-black/60 p-3.5 rounded-2xl border border-amber-500/40 text-amber-200 hover:text-white transition-all duration-200 hover:scale-115 hover:-translate-y-1 active:scale-90 shadow-md will-change-transform"
                >
                  <Instagram className="w-6 h-6" />
                </a>
              </div>
            </div>
            <p className="text-amber-200/90 text-xs mt-6 font-medium">
              {"Comparte tus fotos con #ZooMAT"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

import { Link } from "react-router";
import {
  ArrowRight,
  Clock3,
  Facebook,
  Instagram,
  Mail,
  MapPin,
  Phone,
} from "lucide-react";
import { useZoo } from "../context/ZooContext";
import { GoogleMapsEmbed } from "../components/GoogleMapsEmbed";
import { ZOOMAT_DIRECTIONS_URL } from "../utils/zoomatLocation";

function TikTokIcon({ className }: { className?: string }) {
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
      aria-hidden="true"
    >
      <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
    </svg>
  );
}

export function Contact() {
  const { currentLang } = useZoo();
  const isEs = currentLang === "es";
  const contactInfo = [
    {
      icon: Phone,
      title: isEs ? "Teléfono" : "Phone",
      details: ["(961) 614-4700", isEs ? "Lun–Vie, 9:00–17:00" : "Mon–Fri, 9:00 AM–5:00 PM"],
      href: "tel:+529616144700",
    },
    {
      icon: Mail,
      title: isEs ? "Correo electrónico" : "Email",
      details: ["contacto@zoologico.gob.mx", isEs ? "Respuesta en 24–48 horas" : "Reply within 24–48 hours"],
      href: "mailto:contacto@zoologico.gob.mx",
    },
    {
      icon: MapPin,
      title: isEs ? "Dirección" : "Address",
      details: ["Calzada Cerro Hueco s/n", "Tuxtla Gutiérrez, Chiapas"],
    },
    {
      icon: Clock3,
      title: isEs ? "Horario de atención" : "Opening hours",
      details: [isEs ? "Martes a domingo: 8:30–16:30" : "Tuesday to Sunday: 8:30 AM–4:30 PM", isEs ? "Lunes cerrado" : "Closed Mondays"],
    },
  ];

  return (
    <div className="min-h-screen bg-[#f5f4ec] pb-14 text-[#202427]">
      <div className="mx-auto max-w-7xl px-5 pt-5 sm:px-6">
        <div className="mb-5 flex items-center gap-2 text-xs text-[#505956]">
          <Link to="/" className="hover:text-[#285943]">{isEs ? "Inicio" : "Home"}</Link>
          <span aria-hidden="true">/</span>
          <span className="font-bold text-[#202427]">{isEs ? "Contacto" : "Contact"}</span>
        </div>

        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="mb-2 flex items-center gap-3 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#285943]">
              <span className="h-px w-5 bg-[#c49a45]" />
              {isEs ? "Estamos para ayudarte" : "We're here to help"}
            </p>
            <h1 className="font-adventure text-4xl font-extrabold text-[#12372a] sm:text-5xl">
              {isEs ? "Contacto y ubicación" : "Contact and location"}
            </h1>
          </div>
          <p className="max-w-md text-sm leading-6 text-[#505956]">
            {isEs ? "Encuentra el ZooMAT y comunícate con nuestro equipo." : "Find ZooMAT and get in touch with our team."}
          </p>
        </div>

        <section className="grid overflow-hidden rounded-[7px] border border-[#dedfd5] bg-white lg:grid-cols-[1.4fr_0.6fr]">
          <GoogleMapsEmbed
            title={isEs ? "Mapa de ubicación del ZooMAT" : "ZooMAT location map"}
            className="h-72 w-full border-0 sm:h-96"
            openMapLabel={isEs ? "Abrir mapa" : "Open map"}
            unsupportedMessage={isEs ? "El mapa no se puede mostrar en este navegador." : "The map cannot be displayed in this browser."}
          />
          <div className="flex flex-col justify-between bg-[#12372a] p-6 text-white sm:p-8">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#b2dec8]">{isEs ? "Visítanos" : "Visit us"}</p>
              <h2 className="mt-2 text-2xl font-extrabold">{isEs ? "Reserva El Zapotal" : "El Zapotal Reserve"}</h2>
              <p className="mt-3 text-sm leading-6 text-white/80">
                Calzada Cerro Hueco s/n, Col. El Zapotal, Tuxtla Gutiérrez, Chiapas.
              </p>
              <div className="mt-5 flex items-start gap-3 border-t border-white/20 pt-4 text-xs leading-5 text-white/80">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#b2dec8]" />
                <span>{isEs ? "Abierto de martes a domingo · 8:30 a 16:30" : "Open Tuesday to Sunday · 8:30 AM to 4:30 PM"}</span>
              </div>
            </div>
            <a
              href={ZOOMAT_DIRECTIONS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-7 inline-flex items-center justify-between gap-3 rounded-[5px] bg-[#f5f4ec] px-4 py-3 text-xs font-bold text-[#12372a] hover:bg-white"
            >
              {isEs ? "Cómo llegar" : "Get directions"}
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </section>

        <section className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {contactInfo.map(({ icon: Icon, title, details, href }) => (
            <article key={title} className="rounded-[6px] border border-[#dedfd5] bg-white p-4">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e8eee5] text-[#285943]"><Icon className="h-4 w-4" /></span>
                <h2 className="text-sm font-extrabold">{title}</h2>
              </div>
              <div className="mt-3 space-y-1 pl-12 text-xs leading-5 text-[#505956]">
                {details.map((detail, index) => (
                  <p key={detail}>
                    {href && index === 0 ? <a href={href} className="font-semibold text-[#285943] hover:underline">{detail}</a> : detail}
                  </p>
                ))}
              </div>
            </article>
          ))}
        </section>

        <section className="mt-5 flex flex-col gap-5 rounded-[7px] border border-[#dedfd5] bg-white p-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <div>
            <p className="text-sm font-extrabold">{isEs ? "Síguenos en redes sociales" : "Follow us on social media"}</p>
            <p className="mt-1 text-xs text-[#505956]">{isEs ? "Encuentra las noticias y actividades del ZooMAT." : "Find ZooMAT news and activities."}</p>
          </div>
          <div className="flex gap-2">
            <a href="https://www.tiktok.com/@zoomat.oficial" target="_blank" rel="noopener noreferrer" aria-label="TikTok ZooMAT" className="flex h-10 w-10 items-center justify-center rounded-[5px] border border-[#dedfd5] text-[#285943] hover:bg-[#e8eee5]"><TikTokIcon className="h-4 w-4" /></a>
            <a href="https://www.facebook.com/ZoomatOficial/" target="_blank" rel="noopener noreferrer" aria-label="Facebook ZooMAT" className="flex h-10 w-10 items-center justify-center rounded-[5px] border border-[#dedfd5] text-[#285943] hover:bg-[#e8eee5]"><Facebook className="h-4 w-4" /></a>
            <a href="https://www.instagram.com/zoomatoficial_/" target="_blank" rel="noopener noreferrer" aria-label="Instagram ZooMAT" className="flex h-10 w-10 items-center justify-center rounded-[5px] border border-[#dedfd5] text-[#285943] hover:bg-[#e8eee5]"><Instagram className="h-4 w-4" /></a>
          </div>
        </section>
      </div>
    </div>
  );
}

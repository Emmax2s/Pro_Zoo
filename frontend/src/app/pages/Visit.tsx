import { Link } from "react-router";
import {
  ArrowRight,
  Bus,
  CalendarDays,
  Car,
  Check,
  Clock3,
  CreditCard,
  MapPin,
  Users,
} from "lucide-react";
import { useZoo } from "../context/ZooContext";
import { GoogleMapsEmbed } from "../components/GoogleMapsEmbed";
import { ZOOMAT_DIRECTIONS_URL } from "../utils/zoomatLocation";
import heroImage from "../../assets/fachada-zoomat.jpg";

const admissionOptions = [
  { label: "Adultos", description: "Mayores de 12 años", price: 30 },
  { label: "Niñas y niños", description: "De 3 a 12 años", price: 15 },
  { label: "Estudiantes", description: "Con credencial vigente", price: 20 },
  { label: "Personas adultas mayores", description: "Mayores de 60 años", price: 15 },
  { label: "Menores de 3 años", description: "Entrada sin costo", price: 0 },
];

const visitTips = [
  "Usa calzado cómodo para caminar por los senderos.",
  "Lleva agua, protector solar y repelente.",
  "Respeta las vallas y no alimentes a los animales.",
  "No utilices flash al fotografiar a las especies.",
  "Mantén limpio el entorno y usa los contenedores.",
  "El recorrido completo puede tomar varias horas.",
];

export function Visit() {
  const { currentLang } = useZoo();
  const isEs = currentLang === "es";
  return (
    <div className="min-h-screen bg-[#f5f4ec] pb-14 text-[#202427]">
      <div className="mx-auto max-w-7xl px-5 pt-5 sm:px-6">
        <div className="mb-5 flex items-center gap-2 text-xs text-[#505956]">
          <Link to="/" className="hover:text-[#285943]">{isEs ? "Inicio" : "Home"}</Link>
          <span aria-hidden="true">/</span>
          <span className="font-bold text-[#202427]">{isEs ? "Visita" : "Visit"}</span>
        </div>

        <section className="grid overflow-hidden rounded-[7px] bg-white lg:grid-cols-[0.85fr_1.15fr]">
          <div className="flex flex-col justify-center px-6 py-8 sm:px-10 sm:py-10">
            <p className="mb-3 flex items-center gap-3 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#285943]">
              <span className="h-px w-5 bg-[#c49a45]" />
              {isEs ? "Visita el ZooMAT" : "Visit ZooMAT"}
            </p>
            <h1 className="font-adventure text-4xl font-extrabold leading-tight text-[#12372a] sm:text-5xl">
              {isEs ? "Planea tu visita" : "Plan your visit"}
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-7 text-[#505956]">
              {isEs
                ? "Consulta horarios, tarifas y recomendaciones para disfrutar una visita al ZooMAT en el corazón de la reserva El Zapotal."
                : "Find opening hours, admission prices and tips for enjoying a visit to ZooMAT in the heart of El Zapotal Reserve."}
            </p>
            <div className="mt-6 flex flex-wrap gap-3 text-xs font-semibold text-[#505956]">
              <span className="inline-flex items-center gap-2"><MapPin className="h-4 w-4 text-[#285943]" />El Zapotal</span>
              <span className="inline-flex items-center gap-2"><CalendarDays className="h-4 w-4 text-[#285943]" />{isEs ? "Martes a domingo" : "Tuesday to Sunday"}</span>
            </div>
          </div>
          <div className="relative min-h-64 bg-[#edf0ee] lg:min-h-[330px]">
            <img src={heroImage} alt={isEs ? "Fachada del ZooMAT" : "ZooMAT facade"} className="absolute inset-0 h-full w-full object-cover" />
            <span className="absolute bottom-3 right-3 bg-[#202427]/90 px-3 py-2 text-[11px] text-white">
              {isEs ? "Reserva El Zapotal · Chiapas" : "El Zapotal Reserve · Chiapas"}
            </span>
          </div>
        </section>

        <section className="mt-6 grid items-start gap-5 lg:grid-cols-[0.85fr_1.15fr]">
          <div className="rounded-[7px] bg-[#12372a] p-6 text-white sm:p-8">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-[#b2dec8]"><Clock3 className="h-5 w-5" /></span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#b2dec8]">{isEs ? "Horarios" : "Opening hours"}</p>
                <h2 className="mt-1 text-xl font-extrabold">{isEs ? "Abierto al público" : "Open to visitors"}</h2>
              </div>
            </div>
            <div className="mt-6 border-t border-white/20 pt-5">
              <p className="text-sm font-bold">{isEs ? "Martes a domingo" : "Tuesday to Sunday"}</p>
              <p className="mt-1 text-2xl font-extrabold">8:30 – 16:30</p>
              <p className="mt-2 text-xs text-white/75">{isEs ? "Último acceso al parque: 15:30" : "Last park entry: 3:30 PM"}</p>
            </div>
            <div className="mt-5 border-t border-white/20 pt-5">
              <p className="text-sm font-bold">{isEs ? "Lunes" : "Monday"}</p>
              <p className="mt-1 text-lg font-bold">{isEs ? "Cerrado" : "Closed"}</p>
              <p className="mt-2 text-xs text-white/75">{isEs ? "Mantenimiento y descanso de la fauna." : "Maintenance and rest for the animals."}</p>
            </div>
          </div>

          <div className="rounded-[7px] border border-[#dedfd5] bg-white p-5 sm:p-7">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#285943]">{isEs ? "Precios de entrada" : "Admission prices"}</p>
                <h2 className="mt-1 text-xl font-extrabold text-[#202427]">{isEs ? "Cuotas de acceso" : "Admission rates"}</h2>
              </div>
              <span className="text-xs text-[#505956]">{isEs ? "MXN por persona" : "MXN per person"}</span>
            </div>
            <div className="mt-4 divide-y divide-[#dedfd5]">
              {admissionOptions.map((option, index) => (
                <div key={option.label} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#202427]">{isEs ? option.label : ["Adults", "Children", "Students", "Older adults", "Under 3"][index]}</p>
                    <p className="mt-0.5 text-xs text-[#505956]">{isEs ? option.description : ["Over 12 years", "Ages 3 to 12", "With valid student ID", "Over 60 years", "Free entry"][index]}</p>
                  </div>
                  <strong className="shrink-0 text-right text-sm text-[#12372a]">{option.price ? `$${option.price}` : (isEs ? "Gratis" : "Free")}</strong>
                </div>
              ))}
            </div>
            <p className="mt-3 flex items-start gap-2 text-[11px] leading-5 text-[#505956]">
              <CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-[#285943]" />
              {isEs ? "Las tarifas están sujetas a cambios. Confirma los precios vigentes en taquilla." : "Rates may change. Please confirm current prices at the ticket counter."}
            </p>
          </div>
        </section>

        <section className="mt-12">
          <div className="mb-5">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#285943]">{isEs ? "Antes de llegar" : "Before you arrive"}</p>
            <h2 className="mt-1 font-adventure text-2xl font-extrabold text-[#202427] sm:text-3xl">{isEs ? "Recomendaciones para tu recorrido" : "Tips for your visit"}</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {visitTips.map((tip, index) => (
              <div key={tip} className="flex gap-3 rounded-[6px] border border-[#dedfd5] bg-white p-4">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#285943]" />
                <p className="text-xs leading-5 text-[#505956]">{isEs ? tip : [
                  "Wear comfortable shoes for the trails.",
                  "Bring water, sunscreen and insect repellent.",
                  "Respect barriers and do not feed the animals.",
                  "Avoid using flash when photographing wildlife.",
                  "Keep the grounds clean and use the bins.",
                  "A complete visit can take several hours.",
                ][index]}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-12 grid gap-5 lg:grid-cols-[1.25fr_0.75fr]">
          <div className="overflow-hidden rounded-[7px] border border-[#dedfd5] bg-white">
            <div className="flex items-center justify-between gap-4 p-5 sm:px-6">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#285943]">{isEs ? "Ubicación" : "Location"}</p>
                <h2 className="mt-1 text-xl font-extrabold">{isEs ? "Cómo llegar al ZooMAT" : "Getting to ZooMAT"}</h2>
              </div>
              <MapPin className="h-5 w-5 shrink-0 text-[#285943]" />
            </div>
            <GoogleMapsEmbed
              title={isEs ? "Mapa de ubicación del ZooMAT" : "ZooMAT location map"}
              className="h-64 w-full border-0 sm:h-80"
              openMapLabel={isEs ? "Abrir mapa" : "Open map"}
              unsupportedMessage={isEs ? "El mapa no se puede mostrar en este navegador." : "The map cannot be displayed in this browser."}
            />
          </div>

          <div className="flex flex-col justify-between rounded-[7px] bg-[#e8eee5] p-6 sm:p-7">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#285943]">{isEs ? "Reserva Natural" : "Nature reserve"}</p>
              <h2 className="mt-2 text-2xl font-extrabold text-[#12372a]">El Zapotal</h2>
              <p className="mt-3 text-sm leading-6 text-[#505956]">
                {isEs
                  ? "Calzada Cerro Hueco s/n, Col. El Zapotal, Tuxtla Gutiérrez, Chiapas."
                  : "Cerro Hueco Road, El Zapotal, Tuxtla Gutiérrez, Chiapas."}
              </p>
              <div className="mt-5 space-y-3 border-t border-[#cbd4ca] pt-4 text-xs text-[#505956]">
                <p className="flex items-start gap-2"><Car className="mt-0.5 h-4 w-4 shrink-0 text-[#285943]" />{isEs ? "Estacionamiento disponible en la entrada." : "Parking is available at the entrance."}</p>
                <p className="flex items-start gap-2"><Bus className="mt-0.5 h-4 w-4 shrink-0 text-[#285943]" />{isEs ? "Consulta rutas de transporte público hacia Cerro Hueco." : "Check public transport routes to Cerro Hueco."}</p>
              </div>
            </div>
            <a href={ZOOMAT_DIRECTIONS_URL} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex items-center justify-center gap-2 rounded-[5px] bg-[#285943] px-4 py-3 text-xs font-bold text-white hover:bg-[#12372a]">
              {isEs ? "Abrir indicaciones" : "Open directions"} <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </section>

        <section className="mt-5 flex flex-col gap-4 rounded-[7px] border border-[#dedfd5] bg-white p-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <div className="flex gap-3">
            <Users className="mt-1 h-5 w-5 shrink-0 text-[#285943]" />
            <div>
              <h2 className="font-bold">{isEs ? "Visitas escolares y recorridos guiados" : "School visits and guided tours"}</h2>
              <p className="mt-1 max-w-2xl text-xs leading-5 text-[#505956]">
                {isEs ? "Consulta disponibilidad para talleres educativos y recorridos de grupos organizados." : "Ask about availability for educational workshops and organized group tours."}
              </p>
            </div>
          </div>
          <Link to="/contacto" className="inline-flex shrink-0 items-center gap-2 text-xs font-bold text-[#285943] underline underline-offset-4">
            {isEs ? "Contactar al equipo" : "Contact the team"} <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      </div>
    </div>
  );
}

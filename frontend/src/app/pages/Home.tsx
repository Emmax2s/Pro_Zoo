import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router";
import {
  ArrowRight, ChevronLeft, ChevronRight, Clock, Leaf, MapPin, PawPrint,
  Play, TreePine
} from "lucide-react";
import { useZoo } from "../context/ZooContext";
import { ResilientImage } from "../components/ResilientImage";
import { GoogleMapsEmbed } from "../components/GoogleMapsEmbed";
import { ZOOMAT_DIRECTIONS_URL } from "../utils/zoomatLocation";
import miguelAlvarezImage from "../../assets/miguel-alvarez-del-toro.jpg";

// ── Hero Carousel (Adaptativo con Fondo Difuminado Ambiental) ─────────────────
function HeroCarousel({ fallbackImage, caption }: { fallbackImage?: string; caption?: string }) {
  const { slides } = useZoo();
  const [current, setCurrent] = useState(0);
  const [playing, setPlaying] = useState(false);
  const total = slides.length;

  const next = useCallback(() => {
    if (total === 0) return;
    setCurrent((c) => (c + 1) % total);
    setPlaying(false);
  }, [total]);

  const prev = useCallback(() => {
    if (total === 0) return;
    setCurrent((c) => (c - 1 + total) % total);
    setPlaying(false);
  }, [total]);

  useEffect(() => {
    if (total === 0 || !slides[current] || slides[current].type === "video") return;
    const id = setTimeout(next, 5000);
    return () => clearTimeout(id);
  }, [current, next, slides, total]);

  if (total === 0) {
    return (
      <div className="relative h-full w-full overflow-hidden bg-[#1e352a]">
        <ResilientImage
          src={fallbackImage}
          alt="Fauna de Chiapas en el Zoológico Regional Miguel Álvarez del Toro"
          className="h-full w-full object-cover object-center"
        />
        {caption && fallbackImage && (
          <span className="absolute bottom-4 right-4 bg-[#202427]/90 px-3 py-2 text-xs text-white">
            {caption}
          </span>
        )}
      </div>
    );
  }

  const slide = slides[current];

  return (
    <div className="relative h-full w-full select-none overflow-hidden bg-[#e8eee8] group">
      {/* Degradados para resaltar botones y texto */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/10 pointer-events-none z-10" />

      {/* Renderizado de Slides */}
      {slides.map((s, i) => (
        <div
          key={s.id || i}
          className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
            i === current ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"
          }`}
        >
          {s.type === "image" ? (
            <div className="w-full h-full relative bg-stone-950 flex items-center justify-center overflow-hidden">
              {/* Fondo desenfocado para rellenar el marco del carrusel */}
              <ResilientImage
                src={s.src}
                fallbackSrc={fallbackImage}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-45 scale-125 pointer-events-none select-none transition-all duration-700"
              />
              <div className="absolute inset-0 bg-black/15 pointer-events-none z-0" />

              {/* Imagen principal del carrusel */}
              <ResilientImage
                src={s.src}
                fallbackSrc={fallbackImage}
                alt={s.alt || "Imagen del carrusel"}
                className="relative z-10 w-full h-full object-cover object-center select-none transition-transform duration-700"
              />
            </div>
          ) : (
            <div className="w-full h-full relative bg-black flex items-center justify-center">
              {(() => {
                const url = s.src || "";
                const ytMatch = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
                if (ytMatch) {
                  return (
                    <iframe
                      src={`https://www.youtube.com/embed/${ytMatch[1]}?autoplay=${playing ? 1 : 0}&enablejsapi=1&rel=0`}
                      title={s.alt || "Video del carrusel"}
                      className="w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  );
                }
                if (url.includes("facebook.com")) {
                  return (
                    <iframe
                      src={`https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=false&autoplay=${playing ? 1 : 0}`}
                      className="w-full h-full border-0"
                      allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                      allowFullScreen
                    />
                  );
                }
                return (
                  <div className="w-full h-full relative flex items-center justify-center">
                    <video
                      src={s.src}
                      poster={s.poster}
                      className="w-full h-full object-cover"
                      loop
                      controls={playing}
                      playsInline
                      ref={(el) => {
                        if (!el) return;
                        if (i === current && playing) {
                          el.play().catch(() => {});
                        } else {
                          el.pause();
                        }
                      }}
                    />
                    {!playing && (
                      <button
                        onClick={() => setPlaying(true)}
                        className="absolute inset-0 flex items-center justify-center bg-black/40 hover:bg-black/50 transition-colors z-20 cursor-pointer"
                      >
                        <span className="w-16 h-16 sm:w-20 sm:h-20 rounded-full wood-texture-bg text-amber-300 border-2 border-amber-400 flex items-center justify-center shadow-2xl hover:scale-110 transition-transform wood-button-shadow">
                          <Play size={32} className="ml-1 fill-amber-300" />
                        </span>
                      </button>
                    )}
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      ))}

      {/* Contador superior (01 / 03) */}
      <div className="absolute top-3 right-3 sm:top-5 sm:right-5 z-20 bg-black/65 backdrop-blur-md text-white font-mono text-[11px] sm:text-xs font-bold px-3 py-1 rounded-full border border-amber-400/30 shadow-xl tracking-wider">
        {String(current + 1).padStart(2, "0")}{" "}
        <span className="text-amber-300/80">/ {String(total).padStart(2, "0")}</span>
      </div>

      {/* Badge de descripción opcional */}
      {slide?.alt && (
        <div className="absolute top-3 left-3 sm:top-5 sm:left-5 z-20 hidden sm:inline-flex items-center gap-2 bg-black/65 backdrop-blur-md text-amber-300 text-xs font-bold px-3.5 py-1 rounded-full border border-amber-400/30 shadow-xl">
          <span>{slide.alt}</span>
        </div>
      )}

      {/* Flechas de navegación rústicas */}
      <button
        onClick={prev}
        className="absolute left-2 sm:left-5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-12 sm:h-12 rounded-full wood-texture-dark border-2 border-amber-500 text-amber-300 flex items-center justify-center shadow-xl hover:scale-110 active:scale-90 hover:border-amber-300 transition-all duration-200 cursor-pointer wood-button-shadow"
        aria-label="Diapositiva anterior"
      >
        <ChevronLeft className="w-5 h-5 sm:w-7 sm:h-7" />
      </button>

      <button
        onClick={next}
        className="absolute right-2 sm:right-5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-12 sm:h-12 rounded-full wood-texture-dark border-2 border-amber-500 text-amber-300 flex items-center justify-center shadow-xl hover:scale-110 active:scale-90 hover:border-amber-300 transition-all duration-200 cursor-pointer wood-button-shadow"
        aria-label="Siguiente diapositiva"
      >
        <ChevronRight className="w-5 h-5 sm:w-7 sm:h-7" />
      </button>

      {/* Puntos indicadoras centrados */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex gap-1.5 bg-black/45 backdrop-blur-md px-3 py-1 rounded-full border border-white/25 shadow-lg">
        {slides.map((_, i) => (
          <button
            key={i}
            onClick={() => {
              setCurrent(i);
              setPlaying(false);
            }}
            className={`rounded-full transition-all duration-200 cursor-pointer ${
              i === current ? "w-5 sm:w-6 h-1.5 bg-amber-400" : "w-1.5 h-1.5 bg-white/60 hover:bg-white"
            }`}
            aria-label={`Diapositiva ${i + 1}`}
          />
        ))}
      </div>
    </div>
  );
}

// ── Main Home Page ────────────────────────────────────────────────────────────
export function Home() {
  const { animals, currentLang } = useZoo();
  const isEs = currentLang === "es";
  const featuredAnimal = animals.find((animal) => /jaguar/i.test(animal.name)) || animals[0];
  const featuredAnimals = animals.slice(0, 3);
  const transparencyResources = [
    {
      href: "https://www.plataformadetransparencia.org.mx/",
      image: "/assets/images/plataforma-nacional-transparencia.png",
      alt: isEs ? "Plataforma Nacional de Transparencia" : "National Transparency Platform",
    },
    {
      href: "https://transparencia.chiapas.gob.mx/PortalGral/SInformacionPublica",
      image: "/assets/images/transparencia-pueblo.png",
      alt: isEs ? "Transparencia para el pueblo de Chiapas" : "Transparency for the people of Chiapas",
    },
    {
      href: "https://transparencia.gob.mx/home.html",
      image: "/assets/images/transparencia-para-el-pueblo.png",
      alt: isEs ? "Transparencia para el Pueblo" : "Transparency for the People",
    },
    {
      href: "https://zoomat.transparencia.chiapas.gob.mx/",
      image: "/assets/images/consulta-transparencia.png",
      alt: isEs ? "Consulta nuestras obligaciones de transparencia" : "View our transparency obligations",
    },
  ];

  return (
    <div className="bg-[#f5f4ec] text-[#202427]">
      <section className="grid min-h-[500px] bg-[#f5f4ec] lg:min-h-[590px] lg:grid-cols-[1.08fr_0.92fr]">
        <div className="flex items-center justify-center px-6 py-12 sm:px-10 lg:order-2 lg:px-12 lg:py-16 xl:px-16">
          <div className="mx-auto w-full max-w-xl">
            <p className="mb-5 flex items-center gap-3 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#285943]">
              <span className="h-px w-5 bg-[#c49a45]" />
              {isEs ? "Reserva El Zapotal · Chiapas" : "El Zapotal Reserve · Chiapas"}
            </p>
            <h1 className="font-adventure text-5xl font-extrabold leading-[1.05] text-[#12372a] sm:text-6xl lg:text-[4.25rem] xl:text-[5rem]">
              {isEs ? <>La fauna de<br />Chiapas, <span className="font-serif font-medium italic text-[#285943]">de cerca</span></> : <>Chiapas wildlife,<br /><span className="font-serif font-medium italic text-[#285943]">up close</span></>}
            </h1>
            <p className="mt-6 max-w-lg text-sm leading-7 text-[#505956] sm:text-base">
              {isEs
                ? "Conoce la fauna nativa de Chiapas en el Zoológico Regional Miguel Álvarez del Toro, en el corazón de El Zapotal."
                : "Meet native Chiapas wildlife at the Miguel Álvarez del Toro Regional Zoo, in the heart of El Zapotal."}
            </p>
            <nav aria-label={isEs ? "Accesos rápidos" : "Quick links"} className="mt-6 border-t border-[#dedfd5] pt-4">
              <p className="mb-3 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#505956]">
                {isEs ? "Accesos rápidos" : "Quick links"}
              </p>
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                <Link to="/especies" className="group inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[5px] border border-[#d5ddd7] bg-white/70 px-2 py-2 text-[11px] font-bold text-[#202427] transition-colors hover:border-[#285943] hover:bg-[#e8eee5] sm:gap-2 sm:px-3 sm:text-xs">
                  <PawPrint className="h-4 w-4 shrink-0 text-[#285943]" />
                  {isEs ? "Especies" : "Species"}
                </Link>
                <Link to="/visita" className="group inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[5px] border border-[#d5ddd7] bg-white/70 px-2 py-2 text-[11px] font-bold text-[#202427] transition-colors hover:border-[#285943] hover:bg-[#e8eee5] sm:gap-2 sm:px-3 sm:text-xs">
                  <Clock className="h-4 w-4 shrink-0 text-[#285943]" />
                  {isEs ? "Visita" : "Visit"}
                </Link>
                <Link to="/mapa" className="group inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[5px] border border-[#d5ddd7] bg-white/70 px-2 py-2 text-[11px] font-bold text-[#202427] transition-colors hover:border-[#285943] hover:bg-[#e8eee5] sm:gap-2 sm:px-3 sm:text-xs">
                  <MapPin className="h-4 w-4 shrink-0 text-[#285943]" />
                  {isEs ? "Mapa" : "Map"}
                </Link>
              </div>
            </nav>
          </div>
        </div>
        <div className="relative min-h-[320px] overflow-hidden bg-[#334a3e] sm:min-h-[440px] lg:order-1 lg:min-h-0">
          <HeroCarousel
            fallbackImage={featuredAnimal?.image || ""}
            caption={featuredAnimal ? `${featuredAnimal.name} · ${featuredAnimal.scientificName}` : ""}
          />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-14 sm:px-6 sm:py-16">
        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="mb-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#285943]">{isEs ? "Fauna nativa" : "Native wildlife"}</p>
            <h2 className="font-adventure text-3xl font-extrabold text-[#202427] sm:text-[2.7rem]">{isEs ? "Conoce la fauna de Chiapas" : "Meet Chiapas wildlife"}</h2>
          </div>
          <Link to="/especies" className="inline-flex items-center gap-2 text-xs font-bold text-[#202427] underline underline-offset-4 hover:text-[#285943]">
            {isEs ? "Ver todas las especies" : "See all species"} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid gap-7 md:grid-cols-3">
          {featuredAnimals.length ? featuredAnimals.map((animal) => (
            <Link key={animal.id} to={`/especies/${animal.id}`} className="group min-w-0">
              <div className="aspect-[1.38] overflow-hidden rounded-[6px] bg-[#edf0ee]">
                <ResilientImage src={animal.image} alt={animal.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
              </div>
              <div className="flex items-center justify-between gap-3 pt-3">
                <div className="min-w-0">
                  <h3 className="truncate text-lg font-extrabold text-[#202427]">{animal.name}</h3>
                  <p className="mt-1 truncate font-serif text-sm italic text-[#505956]">{animal.scientificName}</p>
                </div>
                <ArrowRight className="h-5 w-5 shrink-0 text-[#285943] transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          )) : (
            <div className="col-span-full border border-dashed border-[#b9c5be] bg-white p-8 text-center text-sm text-[#505956]">
              {isEs ? "El catálogo de especies se está actualizando." : "The species catalogue is being updated."}
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-14 sm:px-6 sm:pb-16">
        <div className="grid overflow-hidden rounded-[7px] border border-[#dedfd5] bg-[#e8eee5] md:grid-cols-[240px_1fr]">
          <div className="min-h-64 bg-[#edf0ee] md:min-h-[300px]">
            <img
              src={miguelAlvarezImage}
              alt={isEs ? "Miguel Álvarez del Toro" : "Miguel Álvarez del Toro"}
              className="h-full min-h-64 w-full object-cover object-top md:min-h-[300px]"
            />
          </div>
          <div className="flex flex-col justify-center p-6 sm:p-8 lg:p-10">
            <p className="mb-3 flex items-center gap-3 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#285943]">
              <span className="h-px w-5 bg-[#c49a45]" />
              {isEs ? "Historia del ZooMAT" : "ZooMAT history"}
            </p>
            <h2 className="font-adventure text-2xl font-extrabold leading-tight text-[#12372a] sm:text-3xl">
              {isEs ? "Una vida dedicada a la fauna de Chiapas" : "A life devoted to Chiapas wildlife"}
            </h2>
            <p className="mt-4 max-w-5xl text-justify text-sm leading-7 text-[#505956]">
              {isEs
                ? "Catalogado por la comunidad internacional como «el último naturalista del siglo XX», Miguel Álvarez del Toro (1917-1996) fue un científico autodidacta que dedicó más de cincuenta años al estudio y conservación de la biodiversidad de Chiapas. Llegó a Tuxtla Gutiérrez en 1942 y fundó el primer zoológico regional, consolidando posteriormente el ZooMAT en la reserva El Zapotal bajo una visión pionera: exhibir únicamente fauna nativa en hábitats naturales. Autor de nueve libros fundamentales y descubridor de nuevas especies, su legado científico y conservacionista fue reconocido mundialmente con galardones como el Premio Paul Getty y su inclusión en el cuadro de honor Global-500."
                : "Recognized by the international community as “the last naturalist of the 20th century,” Miguel Álvarez del Toro (1917–1996) was a self-taught scientist who dedicated more than fifty years to studying and conserving Chiapas's biodiversity. He arrived in Tuxtla Gutiérrez in 1942 and founded the first regional zoo, later establishing ZooMAT in El Zapotal Reserve with a pioneering vision: to exhibit only native wildlife in natural habitats. Author of nine foundational books and discoverer of new species, his scientific and conservation legacy was recognized worldwide with honors such as the Paul Getty Award and inclusion on the Global 500 Roll of Honour."}
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-14 sm:px-6 sm:py-16">
        <div className="grid overflow-hidden rounded-[7px] bg-[#12372a] md:grid-cols-2">
          <div className="min-h-64 bg-[#334a3e]">
            <GoogleMapsEmbed
              title={isEs ? "Mapa de cómo llegar al ZooMAT" : "Map showing how to get to ZooMAT"}
              className="h-full min-h-[280px] w-full border-0 md:min-h-[360px]"
              openMapLabel={isEs ? "Abrir mapa" : "Open map"}
              unsupportedMessage={isEs ? "El mapa no se puede mostrar en este navegador." : "The map cannot be displayed in this browser."}
            />
          </div>
          <div className="flex flex-col items-start justify-center p-7 text-white sm:p-10">
            <p className="mb-3 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#b2dec8]">{isEs ? "Planea tu visita" : "Plan your visit"}</p>
            <h2 className="font-adventure text-3xl font-extrabold sm:text-4xl">{isEs ? "Cómo llegar al ZooMAT" : "Getting to ZooMAT"}</h2>
            <p className="mt-4 max-w-lg text-sm leading-6 text-[#e2e8e4]">
              {isEs
                ? "Visítanos en la Reserva El Zapotal, al sur de Tuxtla Gutiérrez."
                : "Visit us at El Zapotal Reserve, south of Tuxtla Gutiérrez."}
            </p>
            <p className="mt-4 inline-flex items-start gap-2 text-xs leading-5 text-[#e2e8e4]">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#b2dec8]" />
              <span>Calzada Cerro Hueco s/n, Col. El Zapotal, Tuxtla Gutiérrez, Chiapas.</span>
            </p>
            <a
              href={ZOOMAT_DIRECTIONS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center gap-2 rounded-[5px] bg-[#f5f4ec] px-4 py-3 text-xs font-bold text-[#12372a] transition-colors hover:bg-white"
            >
              {isEs ? "Abrir indicaciones" : "Open directions"}
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </section>

      <section className="border-t border-[#dedfd5] bg-[#f5f4ec] py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-5 sm:px-6">
          <div>
            <p className="mb-3 flex items-center gap-3 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#285943]"><span className="h-px w-5 bg-[#c49a45]" />{isEs ? "Conservación regional" : "Regional conservation"}</p>
            <h2 className="font-adventure text-3xl font-extrabold text-[#202427] sm:text-[2.7rem]">{isEs ? "El Zapotal y su fauna" : "El Zapotal and its wildlife"}</h2>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-[#505956]">
              {isEs
                ? "En la reserva El Zapotal, el ZooMAT trabaja para conservar la fauna nativa de Chiapas, incluidas especies que solo viven en el estado. Su labor abarca el cuidado de animales, la investigación y la educación ambiental."
                : "At El Zapotal Reserve, ZooMAT works to protect native Chiapas wildlife, including species found only in the state. Its work includes animal care, research and environmental education."}
            </p>
            <div className="mt-5 flex flex-wrap gap-5 text-xs font-bold text-[#202427]">
              <span className="inline-flex items-center gap-2"><Leaf className="h-4 w-4 text-[#285943]" />{isEs ? "Conservación" : "Conservation"}</span>
              <span className="inline-flex items-center gap-2"><PawPrint className="h-4 w-4 text-[#285943]" />{isEs ? "Educación" : "Education"}</span>
              <span className="inline-flex items-center gap-2"><TreePine className="h-4 w-4 text-[#285943]" />{isEs ? "Investigación" : "Research"}</span>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="transparency-links-title" className="border-t border-[#dedfd5] bg-[#f5f4ec] py-8 sm:py-10">
        <div className="mx-auto max-w-7xl px-5 sm:px-6">
          <h2 id="transparency-links-title" className="sr-only">
            {isEs ? "Portales de transparencia" : "Transparency portals"}
          </h2>
          <nav aria-label={isEs ? "Portales de transparencia" : "Transparency portals"} className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            {transparencyResources.map((resource) => (
              <a
                key={resource.image}
                href={resource.href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex aspect-[3.1/1] items-center justify-center overflow-hidden rounded-xl border border-[#dedfd5] bg-white p-1 shadow-sm transition-transform hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285943]"
              >
                <img src={resource.image} alt={resource.alt} loading="lazy" className="h-full w-full object-contain" />
              </a>
            ))}
          </nav>
        </div>
      </section>
    </div>
  );
}
import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { Link, useParams, useSearchParams, useNavigate } from "react-router";
import { Search, Filter, Volume2, MapPin, X, Info, Lightbulb, Globe, VolumeX, Mic, TreePine, Sparkles, Video, Loader2, ArrowRight } from "lucide-react";
import { AnimalCard } from "../components/AnimalCard";
import { useZoo } from "../context/ZooContext";
import { getLocalizedAnimal, useLocalizedAnimal } from "../services/speciesTranslator";
import { playAudioUrl, playChime, speakNarration, stopAllAudio } from "../services/audioPlayer";
import { buildLocalizedNarrationText, generateServerNarration } from "../services/ttsService";
import { ResilientImage } from "../components/ResilientImage";
import catalogFaunaImage from "../../assets/catalogo-fauna.jpg";

const API_BASE_URL = ((import.meta.env.VITE_API_BASE_URL as string | undefined) || "").replace(/\/$/, "");

export function Animals() {
  const { animals, enclosures, setEnclosures, currentLang } = useZoo();
  const isEs = currentLang === "es";
  const { id: pathId } = useParams<{ id?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedEnclosure, setSelectedEnclosure] = useState<string>(() => {
    return searchParams.get("recinto") || searchParams.get("categoria") || "Todos";
  });
  const [selectedStatus, setSelectedStatus] = useState<string>("Todos");
  const [selectedAnimal, setSelectedAnimal] = useState<any | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isLoadingSpeech, setIsLoadingSpeech] = useState(false);
  const speechRequestIdRef = useRef(0);
  const qrLoggedRef = useRef<Record<string, boolean>>({});

  // Cargar recintos actualizados desde la API en montaje
  useEffect(() => {
    let active = true;
    fetch(`${API_BASE_URL || ""}/api/enclosures`, { cache: "no-store" })
      .then(async (res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data) && data.length > 0) {
          setEnclosures(data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [setEnclosures]);

  // Idioma exclusivo del modal de la especie para no afectar el resto de la página
  const [modalLang, setModalLang] = useState<"es" | "en">("es");
  const isModalEs = modalLang === "es";

  // Redirigir a la ficha oficial con diseño dedicado si llega por ?id=... o ?animal=...
  useEffect(() => {
    const targetId = pathId || searchParams.get("id") || searchParams.get("animal");
    if (targetId) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete("id");
      nextParams.delete("animal");
      const queryString = nextParams.toString();
      navigate(`/especies/${encodeURIComponent(targetId)}${queryString ? `?${queryString}` : ""}`, { replace: true });
    }
  }, [pathId, searchParams, navigate]);

  // Stop speech when modal closes or unmounts
  const stopSpeech = useCallback(() => {
    speechRequestIdRef.current += 1;
    stopAllAudio();
    setIsLoadingSpeech(false);
    setIsSpeaking(false);
  }, []);

  const closeModal = () => {
    stopSpeech();
    setSelectedAnimal(null);
    setModalLang("es");
    if (pathId) {
      navigate("/especies", { replace: true });
    }
  };

  const handleToggleModalLanguage = () => {
    stopSpeech();
    setModalLang((prev) => (prev === "es" ? "en" : "es"));
  };

  // Narrar la ficha en español o inglés usando ElevenLabs (voz Mimi México) con respaldo de navegador
  const handleSpeakInfo = async () => {
    if (isSpeaking || isLoadingSpeech) {
      stopSpeech();
      return;
    }

    if (!selectedAnimal) return;

    const requestId = ++speechRequestIdRef.current;
    const loc = selectedLoc || getLocalizedAnimal(selectedAnimal, isModalEs);
    setIsLoadingSpeech(true);
    playChime();

    const fallbackBrowserSpeech = (text: string) => {
      if (speechRequestIdRef.current !== requestId) return;
      speakNarration(
        text,
        isModalEs,
        () => {
          if (speechRequestIdRef.current === requestId) setIsSpeaking(true);
        },
        () => setIsSpeaking(false)
      );
    };

    try {
      const fullSpeechText = await buildLocalizedNarrationText(loc, !isModalEs);
      if (speechRequestIdRef.current !== requestId) return;

      const generated = await generateServerNarration(fullSpeechText, isModalEs ? "es" : "en");
      if (speechRequestIdRef.current !== requestId) return;

      if (generated && generated.url) {
        setIsLoadingSpeech(false);
        playAudioUrl(generated.url, {
          onStart: () => {
            if (speechRequestIdRef.current === requestId) setIsSpeaking(true);
          },
          onPause: () => setIsSpeaking(false),
          onEnd: () => setIsSpeaking(false),
          onError: () => fallbackBrowserSpeech(fullSpeechText),
          onAutoplayBlocked: () => fallbackBrowserSpeech(fullSpeechText),
        });
        return;
      }

      setIsLoadingSpeech(false);
      fallbackBrowserSpeech(fullSpeechText);
    } catch {
      if (speechRequestIdRef.current === requestId) {
        setIsLoadingSpeech(false);
        fallbackBrowserSpeech(loc.name || "");
      }
    }
  };

  // Formateador elegante para nombres de recintos (ej. "MAMIFEROS" -> "Mamíferos")
  const formatEnclosureLabel = useCallback((name: string) => {
    if (!name) return "";
    if (name === name.toUpperCase() && name.length > 2) {
      return name
        .toLowerCase()
        .split(" ")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ");
    }
    return name;
  }, []);

  // Lista dinámica de botones de recintos obtenidos de la base de datos/contexto
  const enclosureButtons = useMemo(() => {
    const allLabel = isEs ? "Todos" : "All";
    if (!enclosures || enclosures.length === 0) {
      return [allLabel, "Mamífero", "Ave", "Reptil", "Anfibio"];
    }
    const names = enclosures.map((e) => e.name.trim()).filter(Boolean);
    const unique = Array.from(new Set(names));
    return [allLabel, ...unique];
  }, [enclosures, isEs]);

  // Lista completa de estados de conservación según la NOM-059 y el panel administrativo (Foto 3)
  const statuses = useMemo(
    () => [
      isEs ? "Todos" : "All",
      "En Peligro de Extinción",
      "Amenazada",
      "Protegida Especial",
      "Preocupación Menor",
    ],
    [isEs]
  );

  const isEnclosureSelected = useCallback(
    (nameOrId: string) => {
      if (nameOrId === "Todos" || nameOrId === "All") {
        return selectedEnclosure === "Todos" || selectedEnclosure === "All";
      }
      return selectedEnclosure.toLowerCase() === nameOrId.toLowerCase();
    },
    [selectedEnclosure]
  );

  const isStatusSelected = useCallback(
    (st: string) => {
      if (st === "Todos" || st === "All") {
        return selectedStatus === "Todos" || selectedStatus === "All";
      }
      const sel = selectedStatus.toLowerCase().trim();
      const target = st.toLowerCase().trim();

      if (sel === target) return true;

      if (
        (sel.includes("peligro") || sel === "endangered") &&
        (target.includes("peligro") || target === "endangered")
      ) {
        return true;
      }
      if (
        (sel.includes("amenaz") || sel === "threatened" || sel.includes("vulnerab")) &&
        (target.includes("amenaz") || target === "threatened" || target.includes("vulnerab"))
      ) {
        return true;
      }
      if (
        (sel.includes("proteg") || sel.includes("special")) &&
        (target.includes("proteg") || target.includes("special"))
      ) {
        return true;
      }
      if (
        (sel.includes("menor") || sel.includes("least")) &&
        (target.includes("menor") || target.includes("least"))
      ) {
        return true;
      }

      return false;
    },
    [selectedStatus]
  );

  const filteredAnimals = animals.filter((animal) => {
    const loc = getLocalizedAnimal(animal, isEs);
    const matchesSearch =
      loc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      animal.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      loc.scientificName.toLowerCase().includes(searchTerm.toLowerCase());

    // 1. Filtrado dinámico por Recinto / Categoría
    const isAllEnc = selectedEnclosure === "Todos" || selectedEnclosure === "All";
    const matchesEnclosure =
      isAllEnc ||
      (() => {
        const sel = selectedEnclosure.toLowerCase().trim();

        // Coincidencia directa por enclosureId
        if (animal.enclosureId) {
          const aEnc = String(animal.enclosureId).toLowerCase().trim();
          if (aEnc === sel) return true;
        }

        // Búsqueda de coincidencia con un recinto registrado
        const targetEnc = enclosures.find(
          (e) => e.name.toLowerCase().trim() === sel || e.id.toLowerCase().trim() === sel
        );

        if (targetEnc) {
          if (animal.enclosureId) {
            const aEnc = String(animal.enclosureId).toLowerCase().trim();
            if (aEnc === targetEnc.id.toLowerCase().trim() || aEnc === targetEnc.name.toLowerCase().trim()) {
              return true;
            }
          }

          // Correlación de nombres entre recinto y categoría (ej. "MAMIFEROS" <-> "Mamífero")
          const encNorm = targetEnc.name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
          const catNorm = (animal.category || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
          if (catNorm && encNorm && (encNorm.includes(catNorm) || catNorm.includes(encNorm))) {
            return true;
          }
        }

        // Coincidencia fallback por categoría tradicional
        const catNorm = (animal.category || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
        const selNorm = sel.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
        if (catNorm && selNorm && (catNorm.includes(selNorm) || selNorm.includes(catNorm))) {
          return true;
        }

        return false;
      })();

    // 2. Filtrado por Estado de Conservación completo (NOM-059)
    const isAllStat = selectedStatus === "Todos" || selectedStatus === "All";
    const matchesStatus =
      isAllStat ||
      isStatusSelected(animal.status || "") ||
      (animal.translatedStatus ? isStatusSelected(animal.translatedStatus) : false) ||
      (loc.status ? isStatusSelected(loc.status) : false);

    return matchesSearch && matchesEnclosure && matchesStatus;
  });

  const getStatusBadgeClass = (status: string) => {
    const s = (status || "").toLowerCase();
    if (s.includes("peligro") || s === "endangered") {
      return "bg-red-600/90 text-white";
    }
    if (s.includes("amenaz") || s === "threatened") {
      return "bg-amber-500/90 text-white";
    }
    if (s.includes("proteg") || s.includes("special")) {
      return "bg-blue-600/90 text-white";
    }
    return "bg-emerald-600/90 text-white";
  };

  const selectedLoc = useLocalizedAnimal(selectedAnimal, isModalEs);
  const selectedStatusValue = statuses.find((status) => isStatusSelected(status)) || statuses[0];

  return (
    <div className="min-h-screen bg-[#f5f4ec] pb-16 text-[#202427]">
      <div className="mx-auto max-w-7xl px-5 pt-5 sm:px-6">
        <section className="grid overflow-hidden rounded-[7px] bg-white lg:grid-cols-[1.15fr_0.85fr]">
          <div className="px-6 py-8 sm:px-10 sm:py-10">
            <p className="mb-3 flex items-center gap-3 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#285943]">
              <span className="h-px w-5 bg-[#c49a45]" />
              {isEs ? "Fauna de Chiapas" : "Wildlife of Chiapas"}
            </p>
            <h1 className="font-adventure max-w-xl text-4xl font-extrabold leading-tight text-[#12372a] sm:text-5xl">
              {isEs ? "Catálogo de fauna nativa" : "Native wildlife catalogue"}
            </h1>
            <p className="mt-4 max-w-lg text-sm leading-6 text-[#505956]">
              {isEs
                ? "Busca por nombre común, nombre científico o recinto. Filtra por grupo de fauna o estado de conservación en México."
                : "Search by common name, scientific name or enclosure. Filter by wildlife group or conservation status in Mexico."}
            </p>
          </div>
          <div className="relative min-h-56 bg-[#edf0ee] lg:min-h-[300px]">
            <img
              src={catalogFaunaImage}
              alt={isEs ? "Collage de fauna del ZooMAT" : "ZooMAT wildlife collage"}
              className="absolute inset-0 h-full w-full object-cover"
            />
          </div>
        </section>

        <section className="mt-5 rounded-[7px] border border-[#dedfd5] bg-white p-5 sm:p-6">
          <div className="flex flex-col gap-5">
            <div>
              <label htmlFor="species-search" className="mb-2 block text-xs font-extrabold text-[#202427]">{isEs ? "Buscar especie" : "Search species"}</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#505956]" />
                <input
                  id="species-search"
                  type="search"
                  placeholder={isEs ? "Ej. tapir, Panthera onca o Vivario" : "e.g. tapir, Panthera onca or Vivarium"}
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  className="h-11 w-full rounded-[5px] border border-[#87958d] bg-white pl-10 pr-3 text-sm text-[#202427] outline-none focus:border-[#285943] focus:ring-2 focus:ring-[#285943]/20"
                />
              </div>
            </div>

            <div className="grid gap-5 lg:grid-cols-[1.25fr_0.75fr]">
              <div>
                <span className="mb-2 block text-xs font-extrabold text-[#202427]">{isEs ? "Grupo de fauna" : "Wildlife group"}</span>
                <div className="flex flex-wrap gap-2">
                  {enclosureButtons.map((name) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => setSelectedEnclosure(name)}
                      className={`rounded-[5px] border px-3 py-2 text-xs font-bold transition-colors ${
                        isEnclosureSelected(name)
                          ? "border-[#285943] bg-[#285943] text-white"
                          : "border-[#b9c5be] bg-[#f5f4ec] text-[#202427] hover:bg-[#e8eee5]"
                      }`}
                    >
                      {formatEnclosureLabel(name)}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label htmlFor="species-status" className="mb-2 block text-xs font-extrabold text-[#202427]">{isEs ? "Conservación en México" : "Conservation status in Mexico"}</label>
                <select
                  id="species-status"
                  value={selectedStatusValue}
                  onChange={(event) => setSelectedStatus(event.target.value)}
                  className="h-11 w-full rounded-[5px] border border-[#87958d] bg-white px-3 text-sm text-[#202427] outline-none focus:border-[#285943] focus:ring-2 focus:ring-[#285943]/20"
                >
                  {statuses.map((status) => (
                    <option key={status} value={status}>
                      {isEs ? status : status === "En Peligro de Extinción" ? "Endangered" : status === "Amenazada" ? "Threatened" : status === "Protegida Especial" ? "Special protection" : status === "Preocupación Menor" ? "Least concern" : "All categories"}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end border-t border-[#dedfd5] pt-4">
              <button
                type="button"
                onClick={() => {
                  setSearchTerm("");
                  setSelectedEnclosure(enclosureButtons[0] || "Todos");
                  setSelectedStatus(statuses[0]);
                }}
                className="rounded-[5px] border border-[#dedfd5] bg-[#f5f4ec] px-3 py-2 text-xs font-bold text-[#505956] hover:bg-[#e8eee5]"
              >
                {isEs ? "Limpiar filtros" : "Clear filters"}
              </button>
            </div>
          </div>
        </section>

        <section className="mt-7">
          <div className="mb-4 flex items-center justify-between gap-4">
            <p className="text-sm text-[#505956]">
              <span className="font-bold text-[#202427]">{filteredAnimals.length}</span> {isEs ? "especies" : "species"}
            </p>
            <Link to="/mapa" className="inline-flex items-center gap-2 text-xs font-bold text-[#202427] hover:text-[#285943]">
              {isEs ? "Explorar por área" : "Explore by area"} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

        {filteredAnimals.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredAnimals.map((animal) => (
              <div
                key={animal.id}
                onClick={() => {
                  navigate(`/especies/${animal.id}`);
                }}
                className="cursor-pointer group flex flex-col h-full"
              >
                <AnimalCard
                  id={String(animal.id)}
                  name={animal.name}
                  scientificName={animal.scientificName}
                  image={animal.image}
                  habitat={animal.habitat}
                  diet={animal.diet}
                  status={animal.status}
                  funFact={animal.funFact}
                  category={animal.category}
                  statusColor={getStatusBadgeClass(animal.status)}
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-[7px] border border-dashed border-[#b9c5be] bg-white p-12 text-center">
            <p className="mb-5 text-sm font-semibold text-[#505956]">
              {isEs ? "No se encontraron especies con los filtros seleccionados." : "No species matched the selected filters."}
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                setSelectedEnclosure(enclosureButtons[0] || "Todos");
                setSelectedStatus(statuses[0]);
              }}
              className="rounded-[5px] bg-[#285943] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#12372a]"
            >
              {isEs ? "Limpiar filtros" : "Clear filters"}
            </button>
          </div>
        )}
        </section>
      </div>

      {/* 4. Modal de Detalle de Especie con Estilo Aventura */}
      {selectedAnimal && selectedLoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          onClick={closeModal}
        >
          <div
            className="relative w-full max-w-4xl min-w-0 bg-white rounded-3xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col border-4 border-[#2b1706]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header del Modal con Textura Madera */}
            <div className="wood-texture-bg text-amber-100 p-6 flex flex-wrap justify-between items-center gap-4 border-b-4 border-amber-700 shadow-lg">
              <div>
                <h2 className="font-adventure text-3xl sm:text-4xl text-amber-200 text-adventure-shadow">
                  {selectedLoc.name}
                </h2>
                <p className="text-amber-300 italic font-medium text-lg mt-0.5 font-serif">
                  ({selectedLoc.scientificName})
                </p>
              </div>
              <div className="flex items-center gap-3">
                {/* Selector de Idioma de la Ficha (Segmented Switch) */}
                <div className="inline-flex items-center rounded-xl bg-white p-1 shadow-md border-2 border-amber-400 gap-1 select-none">
                  <Globe className="w-4 h-4 text-emerald-800 ml-1 mr-0.5" />
                  <button
                    type="button"
                    onClick={() => {
                      if (!isModalEs) handleToggleModalLanguage();
                    }}
                    className={`px-2.5 py-1 rounded-lg font-black text-xs transition-all cursor-pointer ${
                      isModalEs
                        ? "bg-[#2b1810] text-amber-200 shadow-sm"
                        : "text-stone-700 hover:text-stone-950 hover:bg-amber-100/60"
                    }`}
                  >
                    ESPAÑOL
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (isModalEs) handleToggleModalLanguage();
                    }}
                    className={`px-2.5 py-1 rounded-lg font-black text-xs transition-all cursor-pointer ${
                      !isModalEs
                        ? "bg-[#2b1810] text-amber-200 shadow-sm"
                        : "text-stone-700 hover:text-stone-950 hover:bg-amber-100/60"
                    }`}
                  >
                    ENGLISH
                  </button>
                </div>

                <span className="bg-amber-950/80 border border-amber-500 text-amber-200 text-xs font-black uppercase px-3.5 py-1.5 rounded-full shadow-xs">
                  {selectedLoc.status}
                </span>

                <button
                  onClick={closeModal}
                  className="p-2 rounded-full bg-black/40 hover:bg-black/60 text-amber-200 transition-all duration-200 hover:scale-110 active:scale-90 cursor-pointer border border-amber-500/40 will-change-transform"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 md:p-8 overflow-y-auto space-y-6 flex-1 bg-[#faf8f2]">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Left Column: Image & Audio */}
                <div className="space-y-6">
                  <div className="rounded-3xl overflow-hidden border-4 border-amber-950 shadow-xl bg-stone-900 h-72 sm:h-80">
                    <ResilientImage
                      src={selectedAnimal.image}
                      alt={selectedLoc.name}
                      className="w-full h-full object-cover object-center"
                    />
                  </div>

                  {/* Mode Voice / Lectura en Voz Alta */}
                  <div className="bg-gradient-to-r from-amber-950 via-[#8B5A2B] to-[#5C3A1E] text-white rounded-2xl p-5 shadow-lg flex items-center justify-between border-2 border-amber-600/70">
                    <div className="flex items-center gap-3">
                      <div className="p-3 bg-amber-400 text-stone-950 rounded-xl font-bold shadow-md">
                        <Mic className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="font-adventure text-lg text-amber-200">
                          {isModalEs ? "Modo Voz Narradora" : "Voice Reader Mode"}
                        </p>
                        <p className="text-xs text-amber-100/90 font-medium">
                          {isSpeaking
                            ? isModalEs
                              ? "Reproduciendo narración de voz..."
                              : "Playing voice narration..."
                            : isModalEs
                            ? "Escucha la narración oficial"
                            : "Listen to official narration"}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={handleSpeakInfo}
                      className={`px-5 py-3 rounded-xl font-black text-sm flex items-center gap-2 transition-all duration-200 cursor-pointer shadow-md will-change-transform ${
                        isSpeaking
                          ? "bg-rose-600 hover:bg-rose-700 text-white animate-pulse"
                          : "bg-amber-400 hover:bg-amber-300 text-stone-950 hover:scale-105 active:scale-95 hover:-translate-y-0.5"
                      }`}
                    >
                      {isLoadingSpeech ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : isSpeaking ? (
                        <VolumeX className="w-5 h-5" />
                      ) : (
                        <Volume2 className="w-5 h-5" />
                      )}
                      <span>
                        {isLoadingSpeech
                          ? isModalEs ? "Cargando..." : "Loading..."
                          : isSpeaking
                          ? isModalEs ? "Detener" : "Stop"
                          : isModalEs ? "Escuchar" : "Listen"}
                      </span>
                    </button>
                  </div>

                  {/* Native Audio */}
                  <div className="bg-white rounded-2xl p-5 border-2 border-[#e2d5bd] shadow-sm space-y-3">
                    <div className="flex items-center gap-2 text-stone-900 font-black text-sm uppercase tracking-wider">
                      <Volume2 className="w-5 h-5 text-amber-700" />
                      <span>{isModalEs ? "AUDIO DE LA ESPECIE" : "SPECIES AUDIO"}</span>
                    </div>

                    {selectedLoc.audioUrl ? (
                      <audio
                        controls
                        className="w-full rounded-xl bg-stone-900 p-2 text-white"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                          const errBox = document.getElementById("audio-fallback-msg");
                          if (errBox) errBox.style.display = "block";
                        }}
                      >
                        <source src={selectedLoc.audioUrl} />
                        {isModalEs
                          ? "Tu navegador no soporta el reproductor."
                          : "Your browser does not support audio."}
                      </audio>
                    ) : null}

                    <div
                      id="audio-fallback-msg"
                      className={`${
                        selectedLoc.audioUrl ? "hidden" : "block"
                      } bg-[#fcfaf5] text-stone-700 text-xs font-semibold p-3.5 rounded-xl border border-amber-900/15`}
                    >
                      {isModalEs
                        ? "Audio interactivo disponible a través del botón 'Escuchar' del Modo Voz Narradora arriba."
                        : "Interactive audio available via the 'Listen' button in Voice Reader Mode above."}
                    </div>
                  </div>

                  {/* Video en lengua de señas */}
                  <div className="overflow-hidden rounded-2xl border-2 border-[#e2d5bd] bg-white shadow-sm">
                    <div className="flex items-center gap-2 bg-emerald-700 px-5 py-4 text-sm font-black uppercase tracking-wider text-white">
                        <Video className="h-5 w-5 text-amber-300" />
                        <span>{isModalEs ? "INTERPRETACIÓN EN LENGUA DE SEÑAS (LSM)" : "SIGN LANGUAGE INTERPRETATION (LSM)"}</span>
                    </div>

                    <div className="p-3">
                        {selectedLoc.lsmVideoUrl ? (
                          <video
                            src={selectedLoc.lsmVideoUrl}
                            controls
                            playsInline
                            preload="metadata"
                            className="w-full aspect-video rounded-xl bg-slate-950 object-contain"
                          >
                            {isModalEs
                              ? "Tu navegador no soporta la reproducción de video."
                              : "Your browser does not support video playback."}
                          </video>
                        ) : (
                          <div className="rounded-xl border border-emerald-900/10 bg-[#fcfaf5] p-4 text-sm font-semibold leading-relaxed text-stone-700">
                            {isModalEs
                              ? "El video en lengua de señas estará disponible próximamente."
                              : "The sign language video will be available soon."}
                          </div>
                        )}
                    </div>
                  </div>
                </div>

                {/* Right Column: Information & Facts Localized */}
                <div className="space-y-5">
                  <div className="bg-white p-6 rounded-2xl border-2 border-[#e2d5bd] shadow-sm">
                    <div className="flex items-center gap-2 text-stone-900 font-adventure text-lg tracking-wide mb-3 border-b border-amber-900/10 pb-2">
                      <Sparkles className="w-5 h-5 text-amber-600" />
                      <span>{isModalEs ? "SOBRE ESTA ESPECIE" : "ABOUT THIS SPECIES"}</span>
                    </div>
                    <p className="text-stone-800 text-base sm:text-lg font-medium leading-relaxed">
                      {selectedLoc.funFact}
                    </p>
                  </div>

                  <div className="bg-white p-6 rounded-2xl border-2 border-[#e2d5bd] shadow-sm">
                    <div className="flex items-center gap-2 text-stone-900 font-adventure text-lg tracking-wide mb-3 border-b border-amber-900/10 pb-2">
                      <MapPin className="w-5 h-5 text-emerald-700" />
                      <span>{isModalEs ? "HÁBITAT & DISTRIBUCIÓN" : "HABITAT & DISTRIBUTION"}</span>
                    </div>
                    <p className="text-stone-800 text-base sm:text-lg font-medium leading-relaxed">
                      {selectedLoc.habitat}
                    </p>
                  </div>

                  <div className="bg-white p-6 rounded-2xl border-2 border-[#e2d5bd] shadow-sm">
                    <div className="flex items-center gap-2 text-stone-900 font-adventure text-lg tracking-wide mb-3 border-b border-amber-900/10 pb-2">
                      <Lightbulb className="w-5 h-5 text-amber-600" />
                      <span>{isModalEs ? "ALIMENTACIÓN & DIETA" : "DIET & NUTRITION"}</span>
                    </div>
                    <p className="text-stone-800 text-base sm:text-lg font-medium leading-relaxed">
                      {selectedLoc.diet}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

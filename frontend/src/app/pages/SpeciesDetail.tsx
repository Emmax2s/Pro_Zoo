import { useEffect, useLayoutEffect, useMemo, useRef, useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { Link, useParams, useSearchParams } from "react-router";
import {
  Volume2,
  Globe,
  TreePine,
  MapPin,
  Sparkles,
  ShieldCheck,
  Play,
  Pause,
  ArrowLeft,
  Video,
  Camera,
  Tag,
  Compass,
  X,
  Loader2,
} from "lucide-react";
import { useZoo } from "../context/ZooContext";
import { recordSpeciesVisit } from "../services/analytics";
import { useLocalizedAnimal } from "../services/speciesTranslator";
import { pauseAllAudio, playAudioUrl, resumeAllAudio, speakNarration, stopAllAudio } from "../services/audioPlayer";
import { buildLocalizedNarrationText, generateServerNarration } from "../services/ttsService";
import { Animal } from "../data/zooStore";
import { PublicChatButton } from "../components/PublicChatButton";
import { scrollToTopInstant } from "../utils/scrollToTop";
import { normalizeApiAssetUrl } from "../utils/normalizeApiAssetUrl";
import logoZoomat from "../../assets/logo-zoomat.png";

const API_BASE_URL = ((import.meta.env.VITE_API_BASE_URL as string | undefined) || "").replace(/\/$/, "");

export function SpeciesDetail() {
  const { idOrSlug } = useParams<{ idOrSlug: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { animals, enclosures } = useZoo();
  const { t } = useTranslation();

  const [sheetLang, setSheetLang] = useState<"es" | "en">(() => {
    const urlLang = searchParams.get("lang");
    return urlLang === "en" || urlLang === "es" ? urlLang : "es";
  });

  const [species, setSpecies] = useState<Animal | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [isPausedAudio, setIsPausedAudio] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  useLayoutEffect(() => {
    scrollToTopInstant();
  }, [idOrSlug]);

  const matchedEnclosure = useMemo(() => {
    if (!species) return null;
    return enclosures.find(
      (e) => e.id === species.enclosureId || e.name.toLowerCase() === String(species.enclosureId).toLowerCase()
    );
  }, [enclosures, species]);

  const getStatusBadgeStyle = (status: string) => {
    const s = (status || "").toLowerCase();
    if (s.includes("peligro") || s === "endangered") {
      return "bg-red-800 text-red-50 border-red-400/50";
    }
    if (s.includes("amenaz") || s === "threatened") {
      return "bg-amber-700 text-amber-50 border-amber-400/50";
    }
    if (s.includes("proteg") || s.includes("special")) {
      return "bg-sky-800 text-sky-50 border-sky-400/50";
    }
    return "bg-emerald-800 text-emerald-50 border-emerald-400/50";
  };

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioRequestIdRef = useRef(0);
  const visitLoggedRef = useRef(false);

  useEffect(() => {
    const urlLang = searchParams.get("lang");
    if ((urlLang === "en" || urlLang === "es") && urlLang !== sheetLang) {
      setSheetLang(urlLang);
    }
  }, [searchParams, sheetLang]);

  const isEnglish = sheetLang === "en";

  useEffect(() => {
    if (!idOrSlug) {
      setError(t("speciesDetail.notFound", { lng: sheetLang }));
      setLoading(false);
      return;
    }

    const availableAnimals = animals;
    const findLocal = () =>
      availableAnimals.find(
        (a) =>
          String(a.id) === String(idOrSlug) ||
          a.name.toLowerCase().trim() === decodeURIComponent(idOrSlug).toLowerCase().trim() ||
          a.scientificName.toLowerCase().trim() === decodeURIComponent(idOrSlug).toLowerCase().trim()
      );

    const localMatch = findLocal();
    if (localMatch) {
      setSpecies(localMatch);
      setError("");
      setLoading(false);
    }

    let active = true;
    fetch(`${API_BASE_URL || ""}/api/species/${encodeURIComponent(idOrSlug)}?lang=${sheetLang}`, { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error(t("speciesDetail.apiUnavailable", { lng: sheetLang }));
        const data = await res.json();
        if (active && data) {
          setSpecies({
            id: Number(data.id) || 1,
            name: data.name || "",
            scientificName: data.species || data.scientificName || "",
            category: data.category || "Mamífero",
            status: data.conservation || data.status || "Amenazada",
            habitat: data.habitat || "",
            diet: data.diet || "",
            funFact: data.description || data.funFact || "",
            image: normalizeApiAssetUrl(data.imageUrl || data.image || ""),
            audioUrl: normalizeApiAssetUrl(data.audioDescriptionUrl || data.audioUrl || ""),
            enclosureId: data.enclosureId ?? null,
            mediaImages:
              Array.isArray(data.mediaImages) && data.mediaImages.length > 0
                ? data.mediaImages.slice(0, 4).map(normalizeApiAssetUrl)
                : data.imageUrl
                ? [normalizeApiAssetUrl(data.imageUrl)]
                : data.image
                ? [normalizeApiAssetUrl(data.image)]
                : [],
            mediaVideos: Array.isArray(data.mediaVideos)
              ? data.mediaVideos.slice(0, 2).map(normalizeApiAssetUrl)
              : [],
            lsmVideoUrl: normalizeApiAssetUrl(data.lsmVideoUrl || ""),
            isVisibleToPublic: data.isVisibleToPublic !== false,
          });
          setError("");
        }
      })
      .catch(() => {
        if (active) {
          const fallback = findLocal();
          if (fallback) {
            setSpecies(fallback);
            setError("");
          } else if (!localMatch) {
            setError(t("speciesDetail.notFound", { lng: sheetLang }));
          }
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [idOrSlug, animals, sheetLang, t]);

  useEffect(() => {
    if (!species || visitLoggedRef.current) return;
    visitLoggedRef.current = true;
    const isQr = searchParams.get("scan") === "qr" || window.location.search.includes("qr");
    recordSpeciesVisit(species.id, sheetLang, isQr ? "qr" : "direct");
  }, [species, searchParams, sheetLang]);

  const loc = useLocalizedAnimal(species, !isEnglish);

  const startAudio = useCallback(
    async (targetLoc = loc) => {
      if (!targetLoc) return;

      const requestId = ++audioRequestIdRef.current;
      stopAllAudio();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }

      setIsPlayingAudio(false);
      setIsPausedAudio(false);
      setIsLoadingAudio(true);
      setAutoplayBlocked(false);
      const fallbackSpeak = (text: string) => {
        if (audioRequestIdRef.current !== requestId) return;
        speakNarration(
          text,
          !isEnglish,
          () => {
            if (audioRequestIdRef.current !== requestId) return;
            setIsPlayingAudio(true);
            setIsPausedAudio(false);
          },
          () => {
            if (audioRequestIdRef.current !== requestId) return;
            setIsPlayingAudio(false);
            setIsPausedAudio(false);
          }
        );
      };

      try {
        const narrationText = await buildLocalizedNarrationText(targetLoc, isEnglish);
        if (audioRequestIdRef.current !== requestId) return;

        // Prioridad principal: lectura bilingüe de la ficha con ElevenLabs (voz Mimi México)
        const generated = await generateServerNarration(narrationText, isEnglish ? "en" : "es");
        if (audioRequestIdRef.current !== requestId) return;

        if (generated && generated.url) {
          setIsLoadingAudio(false);
          const audio = playAudioUrl(generated.url, {
            onStart: () => {
              if (audioRequestIdRef.current !== requestId) return;
              setIsPlayingAudio(true);
              setIsPausedAudio(false);
              setAutoplayBlocked(false);
            },
            onPause: () => {
              if (audioRequestIdRef.current !== requestId) return;
              setIsPlayingAudio(false);
              setIsPausedAudio(true);
            },
            onEnd: () => {
              if (audioRequestIdRef.current !== requestId) return;
              audioRef.current = null;
              setIsPlayingAudio(false);
              setIsPausedAudio(false);
            },
            onError: () => {
              if (audioRequestIdRef.current !== requestId) return;
              audioRef.current = null;
              fallbackSpeak(narrationText);
            },
            onAutoplayBlocked: () => {
              if (audioRequestIdRef.current !== requestId) return;
              setAutoplayBlocked(true);
              audioRef.current = null;
              setIsPlayingAudio(false);
            },
          });
          audioRef.current = audio;
          return;
        }

        // Respaldo secundario si el admin subió un audio manual en español y falla /api/tts
        if (!isEnglish && targetLoc.audioUrl && !targetLoc.audioUrl.includes("example.com")) {
          setIsLoadingAudio(false);
          const audio = playAudioUrl(targetLoc.audioUrl, {
            onStart: () => {
              if (audioRequestIdRef.current !== requestId) return;
              setIsPlayingAudio(true);
              setIsPausedAudio(false);
              setAutoplayBlocked(false);
            },
            onPause: () => {
              if (audioRequestIdRef.current !== requestId) return;
              setIsPlayingAudio(false);
              setIsPausedAudio(true);
            },
            onEnd: () => {
              if (audioRequestIdRef.current !== requestId) return;
              audioRef.current = null;
              setIsPlayingAudio(false);
              setIsPausedAudio(false);
            },
            onError: () => {
              if (audioRequestIdRef.current !== requestId) return;
              audioRef.current = null;
              fallbackSpeak(narrationText);
            },
            onAutoplayBlocked: () => {
              if (audioRequestIdRef.current !== requestId) return;
              setAutoplayBlocked(true);
              audioRef.current = null;
              setIsPlayingAudio(false);
            },
          });
          audioRef.current = audio;
          return;
        }

        setIsLoadingAudio(false);
        fallbackSpeak(narrationText);
      } catch {
        if (audioRequestIdRef.current === requestId) {
          setIsLoadingAudio(false);
          const basicText = await buildLocalizedNarrationText(targetLoc, isEnglish).catch(
            () => targetLoc.name
          );
          fallbackSpeak(basicText);
        }
      }
    },
    [loc, isEnglish]
  );

  const toggleAudio = useCallback(() => {
    if (isLoadingAudio) {
      audioRequestIdRef.current += 1;
      setIsLoadingAudio(false);
      stopAllAudio();
      return;
    }
    if (isPlayingAudio) {
      if (audioRef.current) audioRef.current.pause();
      else pauseAllAudio();
      setIsPlayingAudio(false);
      setIsPausedAudio(true);
    } else if (isPausedAudio) {
      if (audioRef.current) {
        void audioRef.current.play().catch(() => {
          setIsPlayingAudio(false);
          setIsPausedAudio(false);
          setAutoplayBlocked(true);
        });
      } else {
        resumeAllAudio();
        setIsPlayingAudio(true);
      }
      setIsPausedAudio(false);
    } else {
      startAudio();
    }
  }, [isLoadingAudio, isPausedAudio, isPlayingAudio, startAudio]);

  const hasAutoPlayedRef = useRef(false);
  useEffect(() => {
    if (!loc || hasAutoPlayedRef.current) return;
    const isQr = searchParams.get("scan") === "qr" || window.location.search.includes("qr");
    if (!isQr) return;
    hasAutoPlayedRef.current = true;
    const timer = setTimeout(() => {
      startAudio(loc);
    }, 600);
    return () => clearTimeout(timer);
  }, [loc, searchParams, startAudio]);

  useEffect(() => {
    return () => {
      audioRequestIdRef.current += 1;
      audioRef.current?.pause();
      audioRef.current = null;
      stopAllAudio();
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxImage(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggleLanguage = () => {
    audioRequestIdRef.current += 1;
    stopAllAudio();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setIsLoadingAudio(false);
    setIsPlayingAudio(false);
    setIsPausedAudio(false);
    const nextLang = isEnglish ? "es" : "en";
    setSheetLang(nextLang);
    const newParams = new URLSearchParams(searchParams);
    newParams.set("lang", nextLang);
    setSearchParams(newParams, { replace: true });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f6f1e4] flex items-center justify-center p-6">
        <div className="text-center space-y-4">
          <div className="w-14 h-14 border-4 border-emerald-700 border-t-amber-400 rounded-full animate-spin mx-auto" />
          <p className="font-adventure text-xl sm:text-2xl font-bold text-[#2b1810]">
            {t("speciesDetail.loading", { lng: sheetLang })}
          </p>
        </div>
      </div>
    );
  }

  if (error || !species || !loc) {
    return (
      <div className="min-h-screen bg-[#f6f1e4] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border-2 border-[#dccab0] shadow-xl text-center space-y-5">
          <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto text-emerald-800 border border-emerald-300">
            <TreePine className="w-8 h-8" />
          </div>
          <h2 className="font-adventure text-2xl sm:text-3xl font-extrabold text-[#2b1810]">
            {t("speciesDetail.notFound", { lng: sheetLang })}
          </h2>
          <p className="text-stone-600 text-sm sm:text-base">
            {error || t("speciesDetail.notFoundDescription", { lng: sheetLang })}
          </p>
          <Link
            to="/especies"
            className="inline-flex items-center gap-2 wood-texture-bg text-amber-200 border-2 border-amber-600 px-6 py-3 rounded-2xl font-adventure text-base shadow-lg wood-button-shadow"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>{t("speciesDetail.backToCatalog", { lng: sheetLang })}</span>
          </Link>
        </div>
        <PublicChatButton />
      </div>
    );
  }

  const extraImages = (loc.mediaImages || []).filter((url) => Boolean(url) && url !== species.image);
  const extraVideos = (loc.mediaVideos || []).filter(Boolean);
  const hasExtraMedia = extraImages.length > 0 || extraVideos.length > 0;
  const enclosureLabel = matchedEnclosure ? matchedEnclosure.name : loc.category || species.category;

  return (
    <div className="min-h-screen bg-[#f6f1e4] text-stone-900 flex flex-col">
      {/* 1. Barra Superior Exclusiva de la Ficha ZooMAT (Sin Barra de Gobierno) */}
      <header className="sticky top-0 z-40 wood-texture-bg border-b-2 border-[#2b1706] shadow-md safe-top">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <Link
              to="/especies"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/35 hover:bg-black/55 text-amber-200 border border-amber-400/40 text-xs sm:text-sm font-bold transition-colors shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden xs:inline">{isEnglish ? "Catalog" : "Catálogo"}</span>
            </Link>

            <Link to="/" className="flex items-center gap-2 min-w-0 group">
              <img
                src={logoZoomat}
                alt="Logo ZooMAT"
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white p-0.5 object-contain border border-amber-400/70 shrink-0"
              />
              <div className="min-w-0 leading-tight">
                <span className="block text-xs sm:text-sm font-black text-amber-200 tracking-wide truncate">
                  ZooMAT
                </span>
                <span className="hidden sm:block text-[10px] text-amber-100/80 font-semibold uppercase tracking-wider truncate">
                  {t("speciesDetail.qrGuide", { lng: sheetLang })}
                </span>
              </div>
            </Link>
          </div>

          {/* Selector de Idioma */}
          <div className="inline-flex items-center rounded-xl bg-black/35 p-1 border border-amber-400/40 gap-1 shrink-0 select-none">
            <Globe className="w-3.5 h-3.5 text-amber-300 ml-1 hidden sm:block" />
            <button
              type="button"
              onClick={() => { if (sheetLang !== "es") toggleLanguage(); }}
              className={`px-2.5 sm:px-3 py-1 rounded-lg font-black text-[11px] sm:text-xs transition-colors cursor-pointer ${
                !isEnglish ? "bg-amber-400 text-[#2b1810] shadow-xs" : "text-amber-100 hover:bg-white/10"
              }`}
            >
              ESPAÑOL
            </button>
            <button
              type="button"
              onClick={() => { if (sheetLang !== "en") toggleLanguage(); }}
              className={`px-2.5 sm:px-3 py-1 rounded-lg font-black text-[11px] sm:text-xs transition-colors cursor-pointer ${
                isEnglish ? "bg-amber-400 text-[#2b1810] shadow-xs" : "text-amber-100 hover:bg-white/10"
              }`}
            >
              ENGLISH
            </button>
          </div>
        </div>
      </header>

      {/* 2. Contenido Principal Organizado */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-8 space-y-6">
        {/* Tarjeta Hero Unificada: Foto + Identidad + Audioguía */}
        <section className="no-reveal bg-[#fffdf9] rounded-3xl border-2 border-[#dccab0] shadow-lg overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Columna Foto */}
            <div className="lg:col-span-5 relative min-h-[240px] sm:min-h-[300px] lg:min-h-[360px] bg-stone-950 flex items-center justify-center overflow-hidden border-b-2 lg:border-b-0 lg:border-r-2 border-[#dccab0]">
              {species.image ? (
                <>
                  <img
                    src={species.image}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 w-full h-full object-cover blur-md opacity-35 scale-105 pointer-events-none"
                  />
                  <img
                    src={species.image}
                    alt={loc.name || species.name}
                    className="relative z-10 w-full h-full max-h-[380px] object-contain p-2"
                  />
                </>
              ) : (
                <div className="text-stone-400 text-sm font-semibold">Sin imagen</div>
              )}

              <div className="absolute top-3 left-3 z-20">
                <span className="bg-[#2b1810]/85 text-amber-200 border border-amber-400/50 text-[11px] font-black px-3 py-1 rounded-full uppercase tracking-wider shadow-sm">
                  {enclosureLabel}
                </span>
              </div>
              <div className="absolute top-3 right-3 z-20">
                <span className={`border text-[11px] font-black px-3 py-1 rounded-full shadow-sm ${getStatusBadgeStyle(loc.status || species.status)}`}>
                  {loc.status || species.status}
                </span>
              </div>
            </div>

            {/* Columna Identidad + Chips + Audioguía */}
            <div className="lg:col-span-7 p-5 sm:p-7 flex flex-col justify-between gap-5 bg-gradient-to-br from-[#fffdf9] to-[#f8f3e7]">
              <div className="space-y-4">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-900 text-amber-300 text-[11px] font-black tracking-wider uppercase">
                  <TreePine className="w-3.5 h-3.5 text-emerald-300" />
                  <span>{t("speciesDetail.qrGuide", { lng: sheetLang })}</span>
                </div>

                <div>
                  <h1 className="font-adventure text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-[#2b1810] leading-tight">
                    {loc.name || species.name}
                  </h1>
                  {(loc.scientificName || species.scientificName) && (
                    <p className="text-base sm:text-xl font-serif italic text-emerald-800 font-semibold mt-1">
                      ({loc.scientificName || species.scientificName})
                    </p>
                  )}
                </div>

                {/* Franja ordenada de datos rápidos */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                  <div className="bg-white rounded-xl px-3.5 py-2.5 border border-[#e3d6be]">
                    <p className="text-[10px] font-black uppercase tracking-wider text-stone-500 flex items-center gap-1">
                      <Compass className="w-3 h-3 text-emerald-700" />
                      <span>{isEnglish ? "Enclosure" : "Recinto"}</span>
                    </p>
                    <p className="text-xs sm:text-sm font-bold text-stone-900 mt-0.5 truncate">{enclosureLabel}</p>
                  </div>

                  <div className="bg-white rounded-xl px-3.5 py-2.5 border border-[#e3d6be]">
                    <p className="text-[10px] font-black uppercase tracking-wider text-stone-500 flex items-center gap-1">
                      <Tag className="w-3 h-3 text-amber-700" />
                      <span>{isEnglish ? "Category" : "Categoría"}</span>
                    </p>
                    <p className="text-xs sm:text-sm font-bold text-stone-900 mt-0.5 truncate">
                      {loc.category || species.category}
                    </p>
                  </div>

                  <div className="bg-white rounded-xl px-3.5 py-2.5 border border-[#e3d6be]">
                    <p className="text-[10px] font-black uppercase tracking-wider text-stone-500 flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3 text-emerald-700" />
                      <span>{isEnglish ? "Status" : "Conservación"}</span>
                    </p>
                    <p className="text-xs sm:text-sm font-bold text-stone-900 mt-0.5 truncate">
                      {loc.status || species.status}
                    </p>
                  </div>
                </div>
              </div>

              {/* Audioguía Oficial integrada en el Hero */}
              <div className="wood-texture-dark text-white p-4 rounded-2xl shadow-md border-2 border-amber-600/70">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={toggleAudio}
                      className="w-12 h-12 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#2b1810] flex items-center justify-center shadow-md flex-shrink-0 cursor-pointer transition-colors"
                      aria-label={isLoadingAudio ? "Cargando audio" : isPlayingAudio ? "Pausar audio" : "Reproducir audio"}
                    >
                      {isLoadingAudio ? (
                        <Loader2 className="w-6 h-6 animate-spin" />
                      ) : isPlayingAudio ? (
                        <Pause className="w-6 h-6" />
                      ) : (
                        <Play className="w-6 h-6 ml-0.5" />
                      )}
                    </button>
                    <div className="min-w-0">
                      <p className="font-adventure text-sm sm:text-base font-bold text-amber-200 leading-tight">
                        {isLoadingAudio
                          ? (isEnglish ? "Preparing audio guide..." : "Preparando audioguía...")
                          : isPlayingAudio
                          ? t("speciesDetail.playingAudio", { lng: sheetLang })
                          : t("speciesDetail.listenAudio", { lng: sheetLang })}
                      </p>
                      <p className="text-amber-100/80 text-xs font-medium mt-0.5">
                        {t("speciesDetail.audioDescription", { lng: sheetLang })}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={toggleAudio}
                    className="hidden sm:inline-flex px-3.5 py-2 rounded-xl bg-amber-100 hover:bg-white text-[#2b1810] font-extrabold text-xs items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                  >
                    <Volume2 className="w-4 h-4 text-emerald-800" />
                    <span>
                      {isLoadingAudio
                        ? (isEnglish ? "Loading..." : "Cargando...")
                        : isPlayingAudio
                        ? t("speciesDetail.pauseAudio", { lng: sheetLang })
                        : t("speciesDetail.playAudio", { lng: sheetLang })}
                    </span>
                  </button>
                </div>

                {autoplayBlocked && !isPlayingAudio && !isLoadingAudio && (
                  <div className="mt-2.5 bg-amber-500/20 border border-amber-300/40 p-2 rounded-xl text-center text-xs font-semibold text-amber-100">
                    {t("speciesDetail.autoplayHint", { lng: sheetLang })}
                  </div>
                )}

                {loc.audioUrl && !loc.audioUrl.includes("example.com") && (
                  <div className="mt-3 pt-3 border-t border-amber-400/25 flex flex-col sm:flex-row sm:items-center gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-200/90 shrink-0">
                      {isEnglish ? "Species Audio" : "Sonido de la especie"}:
                    </span>
                    <audio
                      controls
                      preload="none"
                      className="w-full h-9 rounded-lg"
                      onPlay={(event) => {
                        const audio = event.currentTarget;
                        audioRequestIdRef.current += 1;
                        if (audioRef.current && audioRef.current !== audio) {
                          audioRef.current.pause();
                        }
                        stopAllAudio();
                        audioRef.current = audio;
                        setIsPlayingAudio(true);
                        setIsPausedAudio(false);
                        setAutoplayBlocked(false);
                      }}
                      onPause={(event) => {
                        if (audioRef.current !== event.currentTarget) return;
                        setIsPlayingAudio(false);
                        setIsPausedAudio(!event.currentTarget.ended);
                      }}
                      onEnded={(event) => {
                        if (audioRef.current === event.currentTarget) {
                          audioRef.current = null;
                          setIsPlayingAudio(false);
                          setIsPausedAudio(false);
                        }
                      }}
                      onError={(event) => {
                        if (audioRef.current === event.currentTarget) {
                          audioRef.current = null;
                          setIsPlayingAudio(false);
                          setIsPausedAudio(false);
                        }
                      }}
                    >
                      <source src={loc.audioUrl} />
                    </audio>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* 3. Sección Informativa Estructurada */}
        <section className="space-y-5">
          {/* Sobre esta especie */}
          <div className="bg-[#fffdf9] p-5 sm:p-7 rounded-3xl border-2 border-[#dccab0] border-l-8 border-l-emerald-800 shadow-sm space-y-2.5">
            <h2 className="font-adventure text-xl sm:text-2xl font-extrabold text-[#2b1810] flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-600 shrink-0" />
              <span>{t("speciesDetail.aboutSpecies", { lng: sheetLang })}</span>
            </h2>
            <p className="text-stone-800 text-base sm:text-lg leading-relaxed font-medium">
              {loc.funFact || species.funFact}
            </p>
          </div>

          {/* Hábitat y Dieta lado a lado */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-[#fffdf9] p-5 sm:p-6 rounded-3xl border-2 border-emerald-800/20 shadow-sm space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900">
                <MapPin className="w-4 h-4 text-emerald-700 shrink-0" />
                <h3 className="font-adventure text-sm sm:text-base font-extrabold">
                  {t("speciesDetail.habitatRange", { lng: sheetLang })}
                </h3>
              </div>
              <p className="text-stone-700 text-sm sm:text-base leading-relaxed font-medium">
                {loc.habitat || species.habitat}
              </p>
            </div>

            <div className="bg-[#fffdf9] p-5 sm:p-6 rounded-3xl border-2 border-amber-800/20 shadow-sm space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950">
                <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0" />
                <h3 className="font-adventure text-sm sm:text-base font-extrabold">
                  {t("speciesDetail.dietHabits", { lng: sheetLang })}
                </h3>
              </div>
              <p className="text-stone-700 text-sm sm:text-base leading-relaxed font-medium">
                {loc.diet || species.diet}
              </p>
            </div>
          </div>
        </section>

        {/* 4. Multimedia: Video LSM y Galería organizados en cuadrícula */}
        <section className={`grid grid-cols-1 ${hasExtraMedia ? "lg:grid-cols-12" : ""} gap-6 items-start`}>
          {/* Video en Lengua de Señas Mexicana (LSM) */}
          <div className={`${hasExtraMedia ? "lg:col-span-6" : ""} overflow-hidden rounded-3xl border-2 border-[#3b200d]/35 bg-[#fffdf9] shadow-md`}>
            <div className="wood-texture-bg flex items-center gap-2.5 px-4 sm:px-5 py-3 text-xs sm:text-sm font-black uppercase tracking-wider text-amber-200 border-b-2 border-[#2b1706]">
              <span className="p-1 rounded-lg bg-emerald-800/90 text-amber-300 border border-emerald-400/40 shrink-0">
                <Video className="h-4 w-4" />
              </span>
              <span>
                {isEnglish ? "MEXICAN SIGN LANGUAGE (LSM)" : "LENGUA DE SEÑAS MEXICANA (LSM)"}
              </span>
            </div>
            <div className="p-3 sm:p-4 bg-[#fcfaf5]">
              {loc.lsmVideoUrl || species.lsmVideoUrl ? (
                <video
                  src={loc.lsmVideoUrl || species.lsmVideoUrl}
                  controls
                  playsInline
                  preload="metadata"
                  className="w-full aspect-video rounded-xl bg-stone-950 object-contain shadow-inner"
                >
                  {isEnglish ? "Your browser does not support video playback." : "Tu navegador no soporta la reproducción de video."}
                </video>
              ) : (
                <div className="rounded-xl border border-[#dccab0] bg-white p-4 text-xs sm:text-sm font-semibold leading-relaxed text-stone-600">
                  {isEnglish ? "The official sign language video will be available soon." : "El video en lengua de señas estará disponible próximamente."}
                </div>
              )}
            </div>
          </div>

          {/* Galería Adicional */}
          {hasExtraMedia && (
            <div className="lg:col-span-6 bg-[#fffdf9] rounded-3xl border-2 border-[#dccab0] shadow-md overflow-hidden">
              <div className="bg-emerald-900 px-4 sm:px-5 py-3 text-xs sm:text-sm font-black uppercase tracking-wider text-amber-200 flex items-center gap-2 border-b-2 border-emerald-950">
                <Camera className="w-4 h-4 text-amber-300 shrink-0" />
                <span>{isEnglish ? "Photo & Video Gallery" : "Galería de Fotos y Videos"}</span>
              </div>
              <div className="p-3 sm:p-4 grid grid-cols-2 gap-3">
                {extraImages.map((url, index) => (
                  <button
                    key={url}
                    type="button"
                    onClick={() => setLightboxImage(url)}
                    className="aspect-[4/3] rounded-xl overflow-hidden border-2 border-[#dccab0] hover:border-amber-600 shadow-xs bg-stone-100 cursor-pointer transition-colors"
                    aria-label={`${loc.name || species.name} ${index + 1}`}
                  >
                    <img
                      src={url}
                      alt={`${loc.name || species.name} ${index + 1}`}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
                {extraVideos.map((url) => (
                  <div key={url} className="aspect-[4/3] rounded-xl overflow-hidden border-2 border-[#dccab0] shadow-xs bg-black">
                    <video
                      src={url}
                      controls
                      playsInline
                      preload="metadata"
                      className="w-full h-full object-cover"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </main>

      {/* 5. Pie Compacto de la Ficha ZooMAT (Sin Barra de Gobierno) */}
      <footer className="border-t-2 border-[#dccab0] bg-[#fbf8ef] py-5 px-4 safe-bottom">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs sm:text-sm text-stone-700">
          <p className="font-bold text-[#2b1810] text-center sm:text-left">
            Zoológico Regional Miguel Álvarez del Toro (ZooMAT) • Conservación de Fauna Nativa
          </p>
          <div className="flex items-center gap-3">
            <Link
              to="/especies"
              className="px-3.5 py-1.5 rounded-xl bg-white border border-[#dccab0] hover:border-emerald-700 text-emerald-900 font-bold transition-colors"
            >
              {isEnglish ? "All Species" : "Ver Catálogo"}
            </Link>
            <Link
              to="/mapa"
              className="px-3.5 py-1.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-amber-200 font-bold transition-colors"
            >
              {isEnglish ? "3D Map" : "Mapa 3D"}
            </Link>
          </div>
        </div>
      </footer>

      {/* Lightbox de Galería */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxImage(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            className="absolute top-4 right-4 p-2.5 rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer"
            aria-label="Cerrar imagen"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={lightboxImage}
            alt={loc.name || species.name}
            className="max-w-full max-h-[85vh] object-contain rounded-2xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      <PublicChatButton />
    </div>
  );
}

import { Info, MapPin, AlertCircle, Lightbulb, ArrowRight } from "lucide-react";
import { Card } from "./ui/card";
import { getLocalizedAnimal } from "../services/speciesTranslator";
import { Animal } from "../data/zooStore";
import { useZoo } from "../context/ZooContext";
import { useTranslation } from "react-i18next";

interface AnimalCardProps {
  id?: string;
  name: string;
  scientificName: string;
  image: string;
  habitat: string;
  diet: string;
  status: string;
  funFact: string;
  statusColor: string;
  category?: string;
}

export function AnimalCard(props: AnimalCardProps) {
  const {
    scientificName,
    image,
    status,
    statusColor,
    category,
  } = props;
  const { currentLang } = useZoo();
  const { t } = useTranslation();
  const isEs = currentLang === "es";

  const loc = getLocalizedAnimal(props as unknown as Animal, isEs);
  const displayName = loc.name;
  const displayScientificName = isEs ? scientificName : loc.scientificName || scientificName;
  const displayHabitat = loc.habitat;
  const displayDiet = loc.diet;
  const displayFunFact = loc.funFact;
  const displayStatus = isEs ? status : loc.status;
  const displayCategory = loc.category || category;

  return (
    <Card className="interactive-card min-w-0 overflow-hidden bg-[#fffdf9] border-2 border-[#dccab0] shadow-md hover:border-amber-600/70 group rounded-3xl flex flex-col h-full">
      {/* Imagen del animal */}
      <div className="relative h-64 sm:h-72 overflow-hidden bg-stone-900 border-b-2 border-[#3b200d]/20">
        <img
          src={image}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover blur-xl opacity-35 scale-110 pointer-events-none"
        />
        <img
          src={image}
          alt={displayName}
          loading="lazy"
          className="relative z-10 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/70 to-transparent z-10 pointer-events-none" />

        {displayCategory && (
          <div className="absolute bottom-3 left-3 z-20 inline-flex items-center px-3 py-1 rounded-full bg-[#2b1810]/85 text-amber-200 border border-amber-400/40 text-[11px] font-extrabold uppercase tracking-wider">
            {displayCategory}
          </div>
        )}

        <div
          className={`card-badge absolute top-3 right-3 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-black uppercase tracking-wider shadow-md ${statusColor}`}
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{displayStatus}</span>
        </div>
      </div>

      {/* Contenido con combinación Selva + Madera + Marfil */}
      <div className="p-5 sm:p-6 space-y-4 flex-1 flex flex-col justify-between bg-gradient-to-b from-[#fffdf9] to-[#f7f2e6]">
        <div>
          <h2 className="font-adventure text-2xl sm:text-3xl font-extrabold text-[#2b1810] group-hover:text-emerald-900 transition-colors leading-tight">
            {displayName}
          </h2>
          <p className="text-sm sm:text-base text-emerald-800 font-serif italic font-semibold mt-1">
            ({displayScientificName})
          </p>
        </div>

        <div className="space-y-3">
          {/* Hábitat (Esmeralda Selva) */}
          <div className="flex items-start gap-3">
            <div className="bg-emerald-100 p-2 rounded-xl text-emerald-800 border border-emerald-300 shrink-0">
              <MapPin className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-black text-emerald-900 uppercase tracking-wider">
                {t("speciesDetail.habitat").toUpperCase()}
              </p>
              <p className="text-sm sm:text-base text-stone-800 font-medium leading-snug">
                {displayHabitat}
              </p>
            </div>
          </div>

          {/* Dieta (Ámbar Madera) */}
          <div className="flex items-start gap-3">
            <div className="bg-amber-100 p-2 rounded-xl text-amber-900 border border-amber-300 shrink-0">
              <Info className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-black text-amber-900 uppercase tracking-wider">
                {t("speciesDetail.diet").toUpperCase()}
              </p>
              <p className="text-sm sm:text-base text-stone-800 font-medium leading-snug">
                {displayDiet}
              </p>
            </div>
          </div>
        </div>

        {/* Dato curioso con acento esmeralda */}
        <div className="pt-3 border-t border-amber-900/15 space-y-3">
          <div className="bg-white p-3.5 rounded-2xl border border-[#e3d6be] border-l-4 border-l-emerald-700 shadow-xs">
            <div className="flex items-center gap-1.5 mb-1 text-emerald-900 font-adventure text-xs font-extrabold uppercase tracking-wider">
              <Lightbulb className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{t("speciesDetail.about")}</span>
            </div>
            <p className="text-xs sm:text-sm text-stone-700 font-medium leading-relaxed line-clamp-3">
              {displayFunFact}
            </p>
          </div>

          <div className="flex items-center justify-end text-xs font-extrabold text-[#2b1810] group-hover:text-emerald-800 transition-colors gap-1">
            <span>{isEs ? "Abrir ficha e historia" : "Open species guide"}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
        </div>
      </div>
    </Card>
  );
}

import { AlertCircle, ArrowRight } from "lucide-react";
import { Card } from "./ui/card";
import { ResilientImage } from "./ResilientImage";
import { getLocalizedAnimal } from "../services/speciesTranslator";
import { Animal } from "../data/zooStore";
import { useZoo } from "../context/ZooContext";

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
  const isEs = currentLang === "es";

  const loc = getLocalizedAnimal(props as unknown as Animal, isEs);
  const displayName = loc.name;
  const displayScientificName = isEs ? scientificName : loc.scientificName || scientificName;
  const displayStatus = isEs ? status : loc.status;
  const displayCategory = loc.category || category;

  return (
    <Card className="group flex h-full min-w-0 flex-col overflow-hidden rounded-[7px] border border-[#dedfd5] bg-white shadow-none transition-colors hover:border-[#91a098]">
      <div className="relative aspect-[1.6] overflow-hidden bg-[#edf0ee]">
        <ResilientImage
          src={image}
          alt={displayName}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </div>
      <div className="flex flex-1 items-start justify-between gap-3 p-4">
        <div className="min-w-0">
          {displayCategory && (
            <p className="text-[11px] font-bold text-[#505956]">{displayCategory}</p>
          )}
          <h2 className="mt-1 truncate text-xl font-extrabold text-[#12372a]">{displayName}</h2>
          <p className="mt-1 truncate font-serif text-sm italic text-[#505956]">{displayScientificName}</p>
          <span className={`mt-3 inline-flex items-center gap-1.5 rounded-[4px] px-2 py-1 text-[10px] font-bold ${statusColor}`}>
            <AlertCircle className="h-3 w-3 shrink-0" />
            {displayStatus}
          </span>
        </div>
        <ArrowRight className="mt-1 h-5 w-5 shrink-0 text-[#285943] transition-transform group-hover:translate-x-1" />
      </div>
    </Card>
  );
}

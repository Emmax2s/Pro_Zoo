import { translateAnimalName, translateTextAsync } from "./speciesTranslator";

const API_BASE_URL = ((import.meta.env.VITE_API_BASE_URL as string | undefined) || "").replace(/\/$/, "");

const CATEGORY_MAP_EN: Record<string, string> = {
  "Mamífero": "Mammal",
  "Ave": "Bird",
  "Reptil": "Reptile",
  "Anfibio": "Amphibian",
  "Pez": "Fish",
  "Invertebrado": "Invertebrate",
};

const STATUS_MAP_EN: Record<string, string> = {
  "En Peligro de Extinción": "Endangered",
  "Amenazada": "Threatened",
  "Protegida Especial": "Special Protection",
  "Preocupación Menor": "Least Concern",
  "Preocupacion Menor": "Least Concern",
  "Vulnerable": "Vulnerable",
  "En Peligro": "Endangered",
};

export interface NarrationSourceFields {
  name: string;
  scientificName?: string;
  category?: string;
  status?: string;
  funFact?: string;
  habitat?: string;
  diet?: string;
}

function resolveTtsAssetUrl(rawUrl: string): string {
  if (!rawUrl) return rawUrl;
  if (/^https?:\/\//i.test(rawUrl)) return rawUrl;
  if (rawUrl.startsWith("/uploads/") && /^https?:\/\//i.test(API_BASE_URL)) {
    try {
      return `${new URL(API_BASE_URL).origin}${rawUrl}`;
    } catch {
      return rawUrl;
    }
  }
  return rawUrl;
}

export function buildSpeciesNarrationText(data: NarrationSourceFields, isEn: boolean): string {
  const parts: string[] = [];

  if (isEn) {
    parts.push(`Official Wildlife Guide: ${data.name}.`);
    if (data.scientificName) parts.push(`Scientific name: ${data.scientificName}.`);
    if (data.category) parts.push(`Classification: ${data.category}.`);
    if (data.status) parts.push(`Conservation status: ${data.status}.`);
    if (data.funFact) parts.push(`About this species: ${data.funFact}.`);
    if (data.habitat) parts.push(`Habitat and distribution: ${data.habitat}.`);
    if (data.diet) parts.push(`Diet and feeding habits: ${data.diet}.`);
  } else {
    parts.push(`Ficha oficial de fauna: ${data.name}.`);
    if (data.scientificName) parts.push(`Nombre científico: ${data.scientificName}.`);
    if (data.category) parts.push(`Clasificación: ${data.category}.`);
    if (data.status) parts.push(`Estado de conservación: ${data.status}.`);
    if (data.funFact) parts.push(`Sobre esta especie: ${data.funFact}.`);
    if (data.habitat) parts.push(`Hábitat y distribución: ${data.habitat}.`);
    if (data.diet) parts.push(`Alimentación: ${data.diet}.`);
  }

  return parts.filter(Boolean).join(" ");
}

/**
 * Traduce de forma completa los campos de la ficha cuando se solicita narración en inglés,
 * y genera el texto listo para enviarse a ElevenLabs (voz Mimi México).
 */
export async function buildLocalizedNarrationText(
  source: NarrationSourceFields,
  isEn: boolean
): Promise<string> {
  if (!isEn) {
    return buildSpeciesNarrationText(source, false);
  }

  const mappedCategory = source.category ? CATEGORY_MAP_EN[source.category] : undefined;
  const mappedStatus = source.status ? STATUS_MAP_EN[source.status] : undefined;

  const [nameEn, funFactEn, habitatEn, dietEn, categoryEn, statusEn] = await Promise.all([
    Promise.resolve(translateAnimalName(source.name)).then((mapped) =>
      mapped || translateTextAsync(source.name, "es", "en")
    ),
    source.funFact ? translateTextAsync(source.funFact, "es", "en") : Promise.resolve(""),
    source.habitat ? translateTextAsync(source.habitat, "es", "en") : Promise.resolve(""),
    source.diet ? translateTextAsync(source.diet, "es", "en") : Promise.resolve(""),
    mappedCategory
      ? Promise.resolve(mappedCategory)
      : source.category
      ? translateTextAsync(source.category, "es", "en")
      : Promise.resolve(""),
    mappedStatus
      ? Promise.resolve(mappedStatus)
      : source.status
      ? translateTextAsync(source.status, "es", "en")
      : Promise.resolve(""),
  ]);

  return buildSpeciesNarrationText(
    {
      name: nameEn || source.name,
      scientificName: source.scientificName,
      category: categoryEn || source.category,
      status: statusEn || source.status,
      funFact: funFactEn || source.funFact,
      habitat: habitatEn || source.habitat,
      diet: dietEn || source.diet,
    },
    true
  );
}

export async function generateServerNarration(text: string, language: "es" | "en") {
  const trimmed = (text || "").trim();
  if (!trimmed) return null;

  try {
    const response = await fetch(`${API_BASE_URL}/api/tts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: trimmed, language }),
    });
    if (!response.ok) return null;
    const data = await response.json().catch(() => ({}));
    if (typeof data.url !== "string" || !data.url) return null;
    return {
      url: resolveTtsAssetUrl(data.url),
      provider: String(data.provider || ""),
      voiceName: typeof data.voiceName === "string" ? data.voiceName : null,
      voiceId: typeof data.voiceId === "string" ? data.voiceId : null,
    };
  } catch {
    return null;
  }
}

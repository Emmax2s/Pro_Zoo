const ELEVENLABS_API_BASE = 'https://api.elevenlabs.io/v1';
const DEFAULT_ELEVENLABS_MODEL = 'eleven_multilingual_v2';
const DEFAULT_OUTPUT_FORMAT = 'mp3_44100_128';
const LEGACY_MIMI_VOICE_ID = 'zrHiDhphv9ZnVXBqCLjz';
const VOICE_CACHE_TTL_MS = 10 * 60 * 1000;

const resolvedVoiceCache = new Map();

function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function getElevenLabsConfig() {
  const apiKey = (process.env.ELEVENLABS_API_KEY || '').trim();
  const configuredVoiceId = (process.env.ELEVENLABS_VOICE_ID || '').trim();
  const voiceNameQuery = (process.env.ELEVENLABS_VOICE_NAME || 'Mimi').trim();
  const modelId = (process.env.ELEVENLABS_MODEL_ID || DEFAULT_ELEVENLABS_MODEL).trim();
  const outputFormat = (process.env.ELEVENLABS_OUTPUT_FORMAT || DEFAULT_OUTPUT_FORMAT).trim();
  const stability = Number(process.env.ELEVENLABS_STABILITY ?? 0.5);
  const similarityBoost = Number(process.env.ELEVENLABS_SIMILARITY_BOOST ?? 0.82);
  const style = Number(process.env.ELEVENLABS_STYLE ?? 0.12);

  return {
    apiKey,
    configuredVoiceId,
    voiceNameQuery,
    modelId,
    outputFormat,
    stability: Number.isFinite(stability) ? stability : 0.5,
    similarityBoost: Number.isFinite(similarityBoost) ? similarityBoost : 0.82,
    style: Number.isFinite(style) ? style : 0.12,
  };
}

function scoreVoiceCandidate(voice, queryName = 'mimi') {
  const name = normalizeText(voice?.name);
  const description = normalizeText(voice?.description);
  const accent = normalizeText(voice?.labels?.accent || voice?.accent);
  const language = normalizeText(voice?.labels?.language || voice?.language);
  const query = normalizeText(queryName) || 'mimi';

  let score = 0;
  if (name === 'mimi mexico' || name === 'mimi (mexico)') score += 120;
  if (name.includes(query)) score += 60;
  if (name.includes('mimi')) score += 50;
  if (name.includes('mexico') || description.includes('mexico') || accent.includes('mexic')) score += 45;
  if (language === 'es' || language.includes('spanish') || language.includes('espanol')) score += 20;
  if (description.includes('mimi')) score += 10;
  return score;
}

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    const data = await response.json().catch(() => ({}));
    return { response, data };
  } finally {
    clearTimeout(timer);
  }
}

export async function resolveElevenLabsVoice() {
  const config = getElevenLabsConfig();
  if (!config.apiKey) {
    return null;
  }

  if (config.configuredVoiceId && config.configuredVoiceId.toLowerCase() !== 'auto') {
    return {
      voiceId: config.configuredVoiceId,
      voiceName: config.voiceNameQuery || 'Mimi México',
      modelId: config.modelId,
    };
  }

  const cacheKey = `${config.apiKey.slice(-6)}:${config.voiceNameQuery}`;
  const cached = resolvedVoiceCache.get(cacheKey);
  if (cached && Date.now() - cached.fetchedAt < VOICE_CACHE_TTL_MS) {
    return {
      voiceId: cached.voiceId,
      voiceName: cached.voiceName,
      modelId: config.modelId,
    };
  }

  const headers = { 'xi-api-key': config.apiKey };

  // 1. Buscar primero entre las voces ya guardadas en la cuenta ("Mimi México" / "Mimi")
  try {
    const { response, data } = await fetchJsonWithTimeout(`${ELEVENLABS_API_BASE}/voices`, { headers });
    if (response.ok && Array.isArray(data?.voices)) {
      const ranked = data.voices
        .map((voice) => ({ voice, score: scoreVoiceCandidate(voice, config.voiceNameQuery) }))
        .filter((item) => item.score >= 50)
        .sort((a, b) => b.score - a.score);

      if (ranked.length > 0) {
        const best = ranked[0].voice;
        const resolved = {
          voiceId: best.voice_id,
          voiceName: best.name || 'Mimi México',
          fetchedAt: Date.now(),
        };
        resolvedVoiceCache.set(cacheKey, resolved);
        return { ...resolved, modelId: config.modelId };
      }
    }
  } catch {
    // Continuar con búsqueda en Voice Library compartida
  }

  // 2. Buscar en la Voice Library compartida de ElevenLabs (ej. Mimi México)
  const searchQueries = [
    `${ELEVENLABS_API_BASE}/shared-voices?search=${encodeURIComponent(config.voiceNameQuery)}&language=es&page_size=20`,
    `${ELEVENLABS_API_BASE}/shared-voices?search=Mimi&page_size=20`,
  ];

  for (const url of searchQueries) {
    try {
      const { response, data } = await fetchJsonWithTimeout(url, { headers });
      if (!response.ok || !Array.isArray(data?.voices) || data.voices.length === 0) continue;

      const ranked = data.voices
        .map((voice) => ({ voice, score: scoreVoiceCandidate(voice, config.voiceNameQuery) }))
        .filter((item) => item.score >= 50)
        .sort((a, b) => b.score - a.score);

      if (ranked.length > 0) {
        const best = ranked[0].voice;
        if (best.public_owner_id && best.voice_id) {
          await fetchJsonWithTimeout(
            `${ELEVENLABS_API_BASE}/voices/add/${encodeURIComponent(best.public_owner_id)}/${encodeURIComponent(best.voice_id)}`,
            {
              method: 'POST',
              headers: {
                ...headers,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({ new_name: best.name || 'Mimi México' }),
            }
          ).catch(() => null);
        }

        const resolved = {
          voiceId: best.voice_id,
          voiceName: best.name || 'Mimi México',
          fetchedAt: Date.now(),
        };
        resolvedVoiceCache.set(cacheKey, resolved);
        return { ...resolved, modelId: config.modelId };
      }
    } catch {
      // Continuar con el siguiente criterio
    }
  }

  // 3. Fallback a la voz estándar pre-made Mimi de ElevenLabs
  const fallback = {
    voiceId: LEGACY_MIMI_VOICE_ID,
    voiceName: 'Mimi',
    fetchedAt: Date.now(),
  };
  resolvedVoiceCache.set(cacheKey, fallback);
  return { ...fallback, modelId: config.modelId };
}

export function getElevenLabsCacheIdentity() {
  const config = getElevenLabsConfig();
  if (!config.apiKey) return null;
  const voiceKey = config.configuredVoiceId || config.voiceNameQuery || 'Mimi';
  return `elevenlabs:${voiceKey}:${config.modelId}`;
}

export function isElevenLabsConfigured() {
  return Boolean(getElevenLabsConfig().apiKey);
}

/**
 * Sintetiza audio MP3 usando ElevenLabs con la voz Mimi México tanto para español como para inglés.
 */
export async function synthesizeWithElevenLabs(text, language = 'es') {
  const config = getElevenLabsConfig();
  if (!config.apiKey) {
    throw new Error('ELEVENLABS_API_KEY no configurada.');
  }

  const voice = await resolveElevenLabsVoice();
  if (!voice?.voiceId) {
    throw new Error('No se pudo resolver la voz de ElevenLabs.');
  }

  const normalizedLanguage = language === 'en' ? 'en' : 'es';
  const payload = {
    text: String(text || '').trim().slice(0, 4800),
    model_id: config.modelId,
    voice_settings: {
      stability: config.stability,
      similarity_boost: config.similarityBoost,
      style: config.style,
      use_speaker_boost: true,
    },
  };

  // Nota: eleven_multilingual_v2 autodetecta el idioma y rechaza language_code;
  // solo los modelos turbo/flash v2.5 aceptan language_code explícito.
  if (/(?:turbo|flash)_v2_5/i.test(config.modelId)) {
    payload.language_code = normalizedLanguage;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);

  try {
    const endpoint = `${ELEVENLABS_API_BASE}/text-to-speech/${encodeURIComponent(voice.voiceId)}?output_format=${encodeURIComponent(config.outputFormat)}`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'xi-api-key': config.apiKey,
        'Content-Type': 'application/json',
        Accept: 'audio/mpeg',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorBody = await response.text().catch(() => '');
      throw new Error(`ElevenLabs HTTP ${response.status}: ${errorBody || response.statusText}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    if (buffer.length === 0) {
      throw new Error('ElevenLabs devolvió un archivo de audio vacío.');
    }

    return {
      buffer,
      voiceId: voice.voiceId,
      voiceName: voice.voiceName,
      modelId: config.modelId,
      provider: 'elevenlabs',
    };
  } finally {
    clearTimeout(timer);
  }
}

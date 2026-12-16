import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { EdgeTTS } from 'node-edge-tts';
import googleTts from 'google-tts-api';
import {
  getElevenLabsCacheIdentity,
  isElevenLabsConfigured,
  synthesizeWithElevenLabs,
} from './elevenLabsService.js';

const uploadsDirectory = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'uploads');
const ttsDirectory = path.join(uploadsDirectory, 'tts');
const MAX_TEXT_LENGTH = 4800;

export function cleanNarrationText(text, language = 'es') {
  let cleaned = String(text || '')
    .replace(/[*"#]/g, '')
    .replace(/\s+/g, ' ');

  if (language === 'es') {
    cleaned = cleaned.replace(/zoomat/gi, 'Zómat');
  }

  return cleaned.trim().slice(0, MAX_TEXT_LENGTH);
}

function getCachePath(text, language, cacheNamespace) {
  const hash = crypto
    .createHash('sha256')
    .update(`${cacheNamespace}:${language}:${text}`)
    .digest('hex');
  return path.join(ttsDirectory, `${hash}.mp3`);
}

async function generateWithEdge(text, outputPath, language) {
  const voice = language === 'en' ? 'en-US-AriaNeural' : 'es-MX-JorgeNeural';
  const tts = new EdgeTTS({
    voice,
    lang: language === 'en' ? 'en-US' : 'es-MX',
    outputFormat: 'audio-24khz-48kbitrate-mono-mp3',
    timeout: 15000,
  });
  await tts.ttsPromise(text, outputPath);
  return 'microsoft-edge';
}

async function generateWithGoogle(text, outputPath, language) {
  const chunks = await googleTts.getAllAudioBase64(text, {
    lang: language === 'en' ? 'en' : 'es',
    slow: false,
    host: language === 'en'
      ? 'https://translate.google.com'
      : 'https://translate.google.com.mx',
    timeout: 15000,
    splitPunct: '.,;:!?¿¡',
  });
  const audio = Buffer.concat(chunks.map(({ base64 }) => Buffer.from(base64, 'base64')));
  await fs.writeFile(outputPath, audio);
  return 'google';
}

export async function generateHybridNarration(text, language = 'es') {
  const normalizedLanguage = language === 'en' ? 'en' : 'es';
  const cleanText = cleanNarrationText(text, normalizedLanguage);
  if (!cleanText) {
    throw new Error('El texto de narración es obligatorio.');
  }

  const elevenIdentity = getElevenLabsCacheIdentity();
  const cacheNamespace = elevenIdentity || 'fallback';
  const outputPath = getCachePath(cleanText, normalizedLanguage, cacheNamespace);
  await fs.mkdir(ttsDirectory, { recursive: true });

  try {
    await fs.access(outputPath);
    return {
      outputPath,
      provider: elevenIdentity ? 'elevenlabs-cache' : 'cache',
      voiceName: elevenIdentity ? 'Mimi México' : undefined,
    };
  } catch {
    // El archivo se genera abajo cuando aún no está en caché.
  }

  // 1. Prioridad principal: ElevenLabs con voz Mimi México (español e inglés)
  if (isElevenLabsConfigured()) {
    try {
      const result = await synthesizeWithElevenLabs(cleanText, normalizedLanguage);
      await fs.writeFile(outputPath, result.buffer);
      return {
        outputPath,
        provider: 'elevenlabs',
        voiceId: result.voiceId,
        voiceName: result.voiceName,
      };
    } catch (elevenError) {
      console.warn(
        '[TTS] ElevenLabs falló, intentando respaldo:',
        elevenError instanceof Error ? elevenError.message : String(elevenError)
      );
    }
  }

  // 2. Respaldo: Microsoft Edge TTS -> Google TTS
  const fallbackPath = getCachePath(cleanText, normalizedLanguage, 'fallback');
  try {
    await fs.access(fallbackPath);
    return { outputPath: fallbackPath, provider: 'cache' };
  } catch {
    // Continuar con generación de respaldo
  }

  try {
    const provider = await generateWithEdge(cleanText, fallbackPath, normalizedLanguage);
    return { outputPath: fallbackPath, provider };
  } catch (edgeError) {
    try {
      const provider = await generateWithGoogle(cleanText, fallbackPath, normalizedLanguage);
      return { outputPath: fallbackPath, provider };
    } catch (googleError) {
      await fs.rm(fallbackPath, { force: true });
      const edgeMessage = edgeError instanceof Error ? edgeError.message : String(edgeError);
      const googleMessage = googleError instanceof Error ? googleError.message : String(googleError);
      throw new Error(`Fallaron ElevenLabs/Edge/Google TTS. Edge: ${edgeMessage}. Google: ${googleMessage}`);
    }
  }
}

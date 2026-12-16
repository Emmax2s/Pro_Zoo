import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
dotenv.config();
dotenv.config({ path: path.resolve(currentDir, '../../.env') });

export const env = {
  // Backend
  port: Number(process.env.PORT || 4000),

  // PostgreSQL
  postgresHost: process.env.POSTGRES_HOST || 'localhost',
  postgresPort: Number(process.env.POSTGRES_PORT || 5432),
  postgresUser: process.env.POSTGRES_USER || 'postgres',
  postgresPassword: process.env.POSTGRES_PASSWORD || 'postgres',
  postgresDatabase: process.env.POSTGRES_DATABASE || 'pro_zoo',
  postgresSsl: process.env.POSTGRES_SSL === 'true',

  // Admin & Security
  adminKey: process.env.ADMIN_API_KEY || 'zoomat-admin-key',
  corsOrigin: process.env.CORS_ORIGIN || '*',
  jwtSecret: process.env.JWT_SECRET || 'super-secret-zoomat-key-2026',
  smtpHost: process.env.SMTP_HOST || 'smtp.gmail.com',
  smtpPort: Number(process.env.SMTP_PORT || 465),
  smtpSecure: process.env.SMTP_SECURE !== 'false',
  smtpUser: process.env.SMTP_USER || '',
  smtpPassword: process.env.SMTP_PASSWORD || '',
  mailFrom: process.env.MAIL_FROM || process.env.SMTP_USER || '',
  publicAppUrl: process.env.PUBLIC_APP_URL || 'https://pruzo.me',
  translationApiUrl: process.env.TRANSLATION_API_URL || 'https://api.mymemory.translated.net/get',
  translationSourceLanguage: process.env.TRANSLATION_SOURCE_LANGUAGE || 'es',
  translationTargetLanguage: process.env.TRANSLATION_TARGET_LANGUAGE || 'en',

  // ElevenLabs Text-to-Speech (Mimi México para español e inglés)
  elevenLabsApiKey: process.env.ELEVENLABS_API_KEY || '',
  elevenLabsVoiceId: process.env.ELEVENLABS_VOICE_ID || '',
  elevenLabsVoiceName: process.env.ELEVENLABS_VOICE_NAME || 'Mimi',
  elevenLabsModelId: process.env.ELEVENLABS_MODEL_ID || 'eleven_multilingual_v2',
};

import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Router } from 'express';
import { verifyToken } from './adminRoutes.js';

const router = Router();
const uploadsDirectory = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'uploads');
const allowedTypes = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
  ['image/gif', 'gif'],
  ['audio/mpeg', 'mp3'],
  ['audio/wav', 'wav'],
  ['audio/x-wav', 'wav'],
  ['audio/ogg', 'ogg'],
  ['audio/webm', 'webm'],
  ['audio/mp4', 'm4a'],
  ['video/mp4', 'mp4'],
  ['video/webm', 'webm'],
  ['video/ogg', 'ogv'],
  ['application/pdf', 'pdf'],
]);

router.post('/', verifyToken, async (req, res, next) => {
  try {
    const { data, filename } = req.body;
    if (typeof data !== 'string' || !data.startsWith('data:')) {
      return res.status(400).json({ message: 'Se requiere un archivo válido.' });
    }

    const match = data.match(/^data:((?:image|audio|video|application)\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/);
    const extension = match && allowedTypes.get(match[1].toLowerCase());
    if (!match || !extension) {
      return res.status(400).json({ message: 'Formato no permitido. Usa imágenes, MP3, WAV, OGG, WEBM, MP4 o PDF.' });
    }

    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length > 1024 * 1024 * 1024) {
      return res.status(413).json({ message: 'El archivo no puede superar 1 GB.' });
    }

    await fs.mkdir(uploadsDirectory, { recursive: true });
    const safeName = path.basename(typeof filename === 'string' ? filename : 'image')
      .replace(/[^a-zA-Z0-9._-]/g, '-')
      .slice(0, 80);
    const storedName = `${crypto.randomUUID()}-${safeName || 'image'}.${extension}`;
    await fs.writeFile(path.join(uploadsDirectory, storedName), buffer);

    const forwardedProtocol = req.get('x-forwarded-proto')?.split(',')[0].trim().toLowerCase();
    const protocol = forwardedProtocol === 'https' ? 'https' : req.protocol;
    const origin = `${protocol}://${req.get('host')}`;
    res.status(201).json({ url: `${origin}/uploads/${encodeURIComponent(storedName)}` });
  } catch (error) {
    next(error);
  }
});

export default router;

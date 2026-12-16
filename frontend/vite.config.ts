import { defineConfig } from 'vite'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import fs from 'fs'
import crypto from 'crypto'
import dotenv from 'dotenv'

dotenv.config({ path: path.resolve(__dirname, '../.env') })

function oklchToSrgbTuple(lVal: number, c: number, hDeg: number): [number, number, number] {
  const hRad = (hDeg * Math.PI) / 180;
  const a = c * Math.cos(hRad);
  const b = c * Math.sin(hRad);
  const l_ = lVal + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = lVal - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = lVal - 0.0894841775 * a - 1.2914855480 * b;
  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;
  const toSrgb = (x: number) => {
    const clamped = Math.max(0, Math.min(1, x));
    const v = clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
    return Math.round(Math.max(0, Math.min(255, v * 255)));
  };
  return [
    toSrgb(+4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    toSrgb(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    toSrgb(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s),
  ];
}

function hexToRgbTuple(hex: string): [number, number, number] | null {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (clean.length === 6) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }
  return null;
}

function downlevelCssForAllBrowsers(css: string): string {
  // 1. Convert all oklch(L C H [/ alpha]) into sRGB hex or rgba()
  let out = css.replace(
    /oklch\(\s*([\d.]+%?)\s+([\d.]+)\s+([\d.]+)(?:deg)?(?:\s*\/\s*([\d.]+%?))?\s*\)/gi,
    (_m, lRaw, cRaw, hRaw, aRaw) => {
      const l = lRaw.endsWith('%') ? parseFloat(lRaw) / 100 : parseFloat(lRaw);
      const c = parseFloat(cRaw);
      const h = parseFloat(hRaw);
      const [r, g, b] = oklchToSrgbTuple(l, c, h);
      if (aRaw) {
        const alpha = aRaw.endsWith('%') ? parseFloat(aRaw) / 100 : parseFloat(aRaw);
        return `rgba(${r},${g},${b},${Number(alpha.toFixed(3))})`;
      }
      const toHex = (n: number) => n.toString(16).padStart(2, '0');
      return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
    }
  );

  // 2. Build variable map for hex colors so color-mix(in oklab, var(--*) XX%, transparent) resolves to rgba()
  const varHexMap = new Map<string, [number, number, number]>();
  varHexMap.set('--color-white', [255, 255, 255]);
  varHexMap.set('--color-black', [0, 0, 0]);
  const varRegex = /(--[a-zA-Z0-9_-]+)\s*:\s*(#[0-9a-fA-F]{3,6})/g;
  let vm: RegExpExecArray | null;
  while ((vm = varRegex.exec(out)) !== null) {
    const rgb = hexToRgbTuple(vm[2]);
    if (rgb) varHexMap.set(vm[1], rgb);
  }
  const refVarRegex = /(--[a-zA-Z0-9_-]+)\s*:\s*var\((--[a-zA-Z0-9_-]+)\)/g;
  for (let pass = 0; pass < 3; pass++) {
    let rm: RegExpExecArray | null;
    refVarRegex.lastIndex = 0;
    while ((rm = refVarRegex.exec(out)) !== null) {
      const target = varHexMap.get(rm[2]);
      if (target && !varHexMap.has(rm[1])) varHexMap.set(rm[1], target);
    }
  }

  out = out.replace(
    /color-mix\(\s*in\s+(?:oklab|srgb)\s*,\s*(?:var\((--[a-zA-Z0-9_-]+)\)|(#[0-9a-fA-F]{3,6}))\s*([\d.]+)%\s*,\s*transparent\s*\)/gi,
    (match, varName, hexLit, pct) => {
      const rgb = varName ? varHexMap.get(varName) : hexLit ? hexToRgbTuple(hexLit) : null;
      if (!rgb) return match;
      const alpha = Number((parseFloat(pct) / 100).toFixed(3));
      return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha})`;
    }
  );

  return out;
}

export default defineConfig({
  envDir: path.resolve(__dirname, '..'),
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'cross-browser-css-compat',
      enforce: 'post',
      generateBundle(_options, bundle) {
        for (const asset of Object.values(bundle)) {
          if (asset.type === 'asset' && asset.fileName.endsWith('.css') && typeof asset.source === 'string') {
            asset.source = downlevelCssForAllBrowsers(asset.source);
          }
        }
      },
    },
    {
      name: 'api-server-middlewares',
      configureServer(server) {
        server.middlewares.use('/api/translate', async (req, res, next) => {
          try {
            let text = '';
            let sl = 'es';
            let tl = 'en';

            if (req.method === 'POST') {
              let body = '';
              for await (const chunk of req) body += chunk;
              const parsed = JSON.parse(body || '{}');
              text = parsed.text || '';
              sl = parsed.from || parsed.sl || 'es';
              tl = parsed.to || parsed.tl || 'en';
            } else {
              const urlObj = new URL(req.url || '', `http://${req.headers.host}`);
              text = urlObj.searchParams.get('text') || urlObj.searchParams.get('q') || '';
              sl = urlObj.searchParams.get('sl') || urlObj.searchParams.get('from') || 'es';
              tl = urlObj.searchParams.get('tl') || urlObj.searchParams.get('to') || 'en';
            }

            if (!text || sl === tl) {
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ translated: text }));
              return;
            }

            const gtxUrl = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sl}&tl=${tl}&dt=t&q=${encodeURIComponent(text.trim())}`;
            const gtxRes = await fetch(gtxUrl);
            if (gtxRes.ok) {
              const gtxData: any = await gtxRes.json();
              if (Array.isArray(gtxData) && Array.isArray(gtxData[0])) {
                const translated = gtxData[0].map((item: any) => item[0]).join('');
                if (translated && translated.trim()) {
                  res.setHeader('Content-Type', 'application/json');
                  res.end(JSON.stringify({ translated }));
                  return;
                }
              }
            }

            // Fallback
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ translated: text }));
          } catch (err: any) {
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ translated: '', error: String(err.message || err) }));
          }
        });

        server.middlewares.use('/api/upload', async (req, res, next) => {
          if (req.method !== 'POST') {
            res.statusCode = 405;
            res.end('Method Not Allowed');
            return;
          }

          try {
            let body = '';
            for await (const chunk of req) body += chunk;
            const { filename, data } = JSON.parse(body as string);
            if (!filename || !data) throw new Error('Missing filename or data');

            const match = String(data).match(/^data:(.+);base64,(.+)$/);
            const base64 = match ? match[2] : String(data);

            const outDir = path.resolve(__dirname, 'public', 'assets', 'uploads');
            fs.mkdirSync(outDir, { recursive: true });
            const safeName = filename.replace(/[^a-zA-Z0-9.\-_]/g, '_');
            const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeName}`;
            const outPath = path.join(outDir, uniqueName);
            fs.writeFileSync(outPath, Buffer.from(base64, 'base64'));

            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ url: `/assets/uploads/${uniqueName}` }));
          } catch (err: any) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: String(err.message || err) }));
          }
        });

        server.middlewares.use('/api/tts', async (req, res, next) => {
          if (req.method !== 'POST') {
            res.statusCode = 405;
            res.end('Method Not Allowed');
            return;
          }

          try {
            let body = '';
            for await (const chunk of req) body += chunk;
            const parsed = JSON.parse(body || '{}');
            const text = String(parsed.text || '').trim();
            const language = parsed.language === 'en' ? 'en' : 'es';

            if (!text) {
              res.statusCode = 400;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: 'Text is required' }));
              return;
            }

            let cleanText = text.replace(/[*"#]/g, '').replace(/\s+/g, ' ');
            if (language === 'es') {
              cleanText = cleanText.replace(/zoomat/gi, 'Zómat');
            }
            cleanText = cleanText.trim().slice(0, 4800);

            const elevenModule = await import('../backend/services/elevenLabsService.js');
            const elevenIdentity = elevenModule.getElevenLabsCacheIdentity();
            const cacheNamespace = elevenIdentity || 'fallback';
            const hash = crypto
              .createHash('sha256')
              .update(`${cacheNamespace}:${language}:${cleanText}`)
              .digest('hex');

            const outDir = path.resolve(__dirname, 'public', 'assets', 'tts');
            fs.mkdirSync(outDir, { recursive: true });
            const outFile = path.join(outDir, `${hash}.mp3`);
            const publicUrl = `/assets/tts/${hash}.mp3`;

            if (fs.existsSync(outFile)) {
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  url: publicUrl,
                  provider: elevenIdentity ? 'elevenlabs-cache' : 'cache',
                  voiceName: elevenIdentity ? 'Mimi México' : null,
                })
              );
              return;
            }

            // 1. Prioridad principal: ElevenLabs (voz Mimi México para español e inglés)
            if (elevenModule.isElevenLabsConfigured()) {
              try {
                const elevenResult = await elevenModule.synthesizeWithElevenLabs(cleanText, language);
                fs.writeFileSync(outFile, elevenResult.buffer);
                res.setHeader('Content-Type', 'application/json');
                res.end(
                  JSON.stringify({
                    url: publicUrl,
                    provider: 'elevenlabs',
                    voiceName: elevenResult.voiceName,
                    voiceId: elevenResult.voiceId,
                  })
                );
                return;
              } catch (elevenErr: any) {
                console.warn('[Vite TTS] ElevenLabs falló, intentando respaldo:', elevenErr?.message || elevenErr);
              }
            }

            // 2. Respaldo: node-edge-tts -> google-tts-api
            const fallbackHash = crypto
              .createHash('sha256')
              .update(`fallback:${language}:${cleanText}`)
              .digest('hex');
            const fallbackFile = path.join(outDir, `${fallbackHash}.mp3`);
            const fallbackUrl = `/assets/tts/${fallbackHash}.mp3`;
            if (fs.existsSync(fallbackFile)) {
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ url: fallbackUrl, provider: 'cache' }));
              return;
            }

            try {
              const { EdgeTTS } = await import('node-edge-tts');
              const voice = language === 'en' ? 'en-US-AriaNeural' : 'es-MX-JorgeNeural';
              const tts = new EdgeTTS({
                voice,
                lang: language === 'en' ? 'en-US' : 'es-MX',
                outputFormat: 'audio-24khz-48kbitrate-mono-mp3',
                timeout: 10000,
              });
              await tts.ttsPromise(cleanText, fallbackFile);
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ url: fallbackUrl, provider: 'edge' }));
              return;
            } catch (edgeErr) {
              try {
                const googleTts = await import('google-tts-api');
                const chunks = await googleTts.getAllAudioBase64(cleanText, {
                  lang: language === 'en' ? 'en' : 'es',
                  slow: false,
                  host: language === 'en' ? 'https://translate.google.com' : 'https://translate.google.com.mx',
                  splitPunct: '.,;:!?¿¡',
                  timeout: 10000,
                });
                const audio = Buffer.concat(chunks.map(({ base64 }: any) => Buffer.from(base64, 'base64')));
                fs.writeFileSync(fallbackFile, audio);
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ url: fallbackUrl, provider: 'google' }));
                return;
              } catch (gErr) {
                res.statusCode = 500;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ error: 'TTS generation failed' }));
                return;
              }
            }
          } catch (err: any) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: String(err.message || err) }));
          }
        });
      },
    },
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    headers: {
      "Cross-Origin-Embedder-Policy": "require-corp",
      "Cross-Origin-Opener-Policy": "same-origin"
    },
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:4000',
        changeOrigin: true,
        secure: false,
      },
      '/uploads': {
        target: 'http://127.0.0.1:4000',
        changeOrigin: true,
      }
    }
  },
  preview: {
    headers: {
      "Cross-Origin-Embedder-Policy": "require-corp",
      "Cross-Origin-Opener-Policy": "same-origin"
    },
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:4000',
        changeOrigin: true,
        secure: false,
      },
      '/uploads': {
        target: 'http://127.0.0.1:4000',
        changeOrigin: true,
      }
    }
  },
  assetsInclude: ['**/*.svg', '**/*.csv'],
  root: __dirname,
  build: {
    outDir: path.resolve(__dirname, '../dist'),
    emptyOutDir: true,
    target: ['es2019', 'chrome79', 'safari13', 'firefox78', 'edge79'],
    cssTarget: ['chrome79', 'safari13', 'firefox78', 'edge79'],
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router'],
          i18n: ['i18next', 'react-i18next'],
          charts: ['recharts'],
          pdf: ['jspdf'],
          icons: ['lucide-react'],
        },
      },
    },
  },
})

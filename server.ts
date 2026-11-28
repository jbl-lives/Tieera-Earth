import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import express from 'express';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_VOICES = new Set(['Kore', 'Zephyr', 'Charon', 'Puck', 'Fenrir']);
const MAX_CACHE_ENTRIES = 160;
const DISK_CACHE_DIR = path.join(os.tmpdir(), 'tierra-tts-cache-v1');

const ttsMemoryCache = new Map<string, string>();
const inflightRequests = new Map<string, Promise<string>>();

// Ensure persistent temp cache directory exists so generated voice clips survive restarts
try {
  fs.mkdirSync(DISK_CACHE_DIR, { recursive: true });
} catch {
  // Fallback cleanly to memory-only cache if filesystem is read-only
}

// Serialized request queue to prevent burst 429 rate-limit spikes against Gemini TTS
let queueTail: Promise<void> = Promise.resolve();
let lastUpstreamCallAt = 0;
const MIN_GAP_MS = 350;

function enqueueUpstream<T>(fn: () => Promise<T>): Promise<T> {
  const run = queueTail.then(async () => {
    const elapsed = Date.now() - lastUpstreamCallAt;
    if (elapsed < MIN_GAP_MS) {
      await new Promise((r) => setTimeout(r, MIN_GAP_MS - elapsed));
    }
    lastUpstreamCallAt = Date.now();
    return fn();
  });
  queueTail = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

function getCacheFilePath(cacheKey: string): string {
  const hash = crypto.createHash('sha256').update(cacheKey).digest('hex');
  return path.join(DISK_CACHE_DIR, `${hash}.wav.b64`);
}

function readCachedAudio(cacheKey: string): string | null {
  const mem = ttsMemoryCache.get(cacheKey);
  if (mem) return mem;

  try {
    const filePath = getCacheFilePath(cacheKey);
    if (fs.existsSync(filePath)) {
      const data = fs.readFileSync(filePath, 'utf8').trim();
      if (data) {
        ttsMemoryCache.set(cacheKey, data);
        return data;
      }
    }
  } catch {
    // Ignore disk cache read issues
  }
  return null;
}

function writeCachedAudio(cacheKey: string, audioBase64: string): void {
  if (ttsMemoryCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = ttsMemoryCache.keys().next().value;
    if (oldestKey) ttsMemoryCache.delete(oldestKey);
  }
  ttsMemoryCache.set(cacheKey, audioBase64);

  try {
    const filePath = getCacheFilePath(cacheKey);
    fs.writeFileSync(filePath, audioBase64, 'utf8');
  } catch {
    // Ignore disk cache write issues
  }
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('MISSING_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function generateVoiceClip(
  text: string,
  voiceName: string,
  style: string
): Promise<string> {
  const cacheKey = `${voiceName}::${style}::${text}`;
  const cached = readCachedAudio(cacheKey);
  if (cached) {
    return cached;
  }

  const existing = inflightRequests.get(cacheKey);
  if (existing) {
    return existing;
  }

  const task = enqueueUpstream(async () => {
    const rechecked = readCachedAudio(cacheKey);
    if (rechecked) return rechecked;

    const ai = getGeminiClient();
    const modelsToTry = ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts'];

    let lastError: unknown;
    for (const model of modelsToTry) {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const response = await ai.models.generateContent({
            model,
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text,
                    speechMetadata: {
                      style,
                    },
                  },
                ],
              },
            ],
            config: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName },
                },
              },
            },
          });

          const base64Audio =
            response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

          if (!base64Audio) {
            throw new Error('EMPTY_AUDIO_RESPONSE');
          }

          writeCachedAudio(cacheKey, base64Audio);
          return base64Audio;
        } catch (err) {
          lastError = err;
          const msg = err instanceof Error ? err.message : String(err);
          const isQuota =
            msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED');
          if (isQuota) {
            // Move immediately to secondary Gemini 3.8 TTS model if available
            break;
          }
          if (attempt === 0) {
            await new Promise((r) => setTimeout(r, 450));
          }
        }
      }
    }

    throw lastError;
  });

  inflightRequests.set(cacheKey, task);
  try {
    return await task;
  } finally {
    inflightRequests.delete(cacheKey);
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  // Allow Capacitor Android/iOS WebViews to reach /api/tts when VITE_API_BASE_URL is configured
  const CAPACITOR_ORIGINS = new Set([
    'https://localhost',
    'http://localhost',
    'capacitor://localhost',
  ]);
  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    if (origin && CAPACITOR_ORIGINS.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
    }
    next();
  });

  app.post('/api/tts', async (req, res) => {
    try {
      const rawText =
        typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      const rawVoice =
        typeof req.body?.voiceName === 'string' ? req.body.voiceName : 'Kore';
      const voiceName = ALLOWED_VOICES.has(rawVoice) ? rawVoice : 'Kore';

      if (!rawText || rawText.length > 260) {
        res.status(400).json({
          error: 'Please provide a spoken cue between 1 and 260 characters.',
        });
        return;
      }

      const style =
        'Warm, gentle, unhurried meditation and breathing coach speaking softly with natural human cadence, relaxed breathy warmth, and calm reassurance—never robotic, mechanical, or rushed.';

      const audioBase64 = await generateVoiceClip(rawText, voiceName, style);
      res.json({
        audioBase64,
        mimeType: 'audio/wav',
        voiceName,
      });
    } catch (err) {
      const errObj = err as { status?: number; message?: string };
      const status = typeof errObj?.status === 'number' ? errObj.status : 500;
      const message = err instanceof Error ? err.message : String(err);

      if (message === 'MISSING_API_KEY') {
        res.status(503).json({
          error:
            'Natural AI voice coaching requires a configured Gemini API key in Settings > Secrets.',
        });
        return;
      }
      if (
        status === 429 ||
        message.includes('429') ||
        message.includes('RESOURCE_EXHAUSTED')
      ) {
        console.warn('TTS rate limit reached:', message.slice(0, 300));
        res.status(429).json({
          code: 'RATE_LIMIT',
          detail: message.slice(0, 260),
          error:
            'AI voice reached its current free-tier Gemini API quota. You can switch to Device Voice right now for uninterrupted spoken coaching, or select a billing-enabled key in Settings > Secrets.',
        });
        return;
      }
      if (
        status === 403 ||
        status === 401 ||
        message.includes('403') ||
        message.includes('PERMISSION_DENIED') ||
        message.includes('API_KEY_INVALID')
      ) {
        res.status(403).json({
          error:
            'Please check your Gemini API key in Settings > Secrets so natural voice coaching can connect.',
        });
        return;
      }
      console.error('TTS generation error:', status, message);
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: `Unable to generate natural coaching audio (${status}). Please try again or switch to Device Voice.`,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Tierra server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

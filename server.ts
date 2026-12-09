import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import http from 'http';
import os from 'os';
import path from 'path';
import { GoogleGenAI } from '@google/genai';

const PORT = 3000;
const TTS_MODEL = 'gemini-3.8-flash-lite-tts';
const VOICE_CACHE_DIR = path.join(os.tmpdir(), 'jejc-ball-brawls-voice-cache');

const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

type BattleVoiceKind = 'domain-expansion' | 'victory' | 'defeat';

const VOICE_PROMPTS: Record<
  BattleVoiceKind,
  { text: string; style: string; voiceName: string }
> = {
  'domain-expansion': {
    text: 'Domain... Expansion!',
    style:
      'Cool, charismatic male anime sorcerer shifting from a composed breathy tone into a fierce, roaring battle shout, crisp clear articulation, clean studio anime voice acting',
    voiceName: 'Charon',
  },
  victory: {
    text: 'Victory!',
    style:
      'Bold, triumphant male anime warrior shouting in exhilarating victory, crisp clear enunciation, proud roaring celebration with clean studio audio quality',
    voiceName: 'Fenrir',
  },
  defeat: {
    text: 'Defeat!',
    style:
      'Deep, dramatic male anime warrior crying out in shocked defeat, rich resonant baritone, crisp articulation, intense emotional weight without distortion',
    voiceName: 'Charon',
  },
};

const cachedVoices = new Map<BattleVoiceKind, string>();
const inFlightVoices = new Map<BattleVoiceKind, Promise<string>>();
let quotaCooldownUntil = 0;

function getDiskCachePath(kind: BattleVoiceKind): string {
  const spec = VOICE_PROMPTS[kind];
  const hash = crypto
    .createHash('sha1')
    .update(JSON.stringify({ model: TTS_MODEL, kind, ...spec }))
    .digest('hex')
    .slice(0, 12);
  return path.join(VOICE_CACHE_DIR, `${kind}-${hash}.wav`);
}

function readDiskCachedVoice(kind: BattleVoiceKind): string | null {
  try {
    const filePath = getDiskCachePath(kind);
    if (fs.existsSync(filePath)) {
      const buf = fs.readFileSync(filePath);
      if (buf.length > 44) {
        return buf.toString('base64');
      }
    }
  } catch {
    // ignore disk cache read errors
  }
  return null;
}

function writeDiskCachedVoice(kind: BattleVoiceKind, base64Audio: string): void {
  try {
    fs.mkdirSync(VOICE_CACHE_DIR, { recursive: true });
    fs.writeFileSync(getDiskCachePath(kind), Buffer.from(base64Audio, 'base64'));
  } catch {
    // ignore disk cache write errors
  }
}

function extractApiErrorInfo(err: unknown): {
  statusCode: number;
  retryAfterSec: number;
  message: string;
} {
  const rawMessage =
    err instanceof Error ? err.message : String(err ?? 'Unknown error');
  const statusProp =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: unknown }).status)
      : NaN;

  const isRateLimit =
    statusProp === 429 ||
    rawMessage.includes('"code":429') ||
    rawMessage.includes('RESOURCE_EXHAUSTED');

  if (isRateLimit) {
    let retryAfterSec = 300;
    const retryMatch = rawMessage.match(/"retryDelay"\s*:\s*"(\d+)s"/);
    if (retryMatch) {
      retryAfterSec = Math.max(60, Math.min(3600, Number(retryMatch[1])));
    }
    return {
      statusCode: 429,
      retryAfterSec,
      message: 'Speech API quota exceeded. Using built-in browser voice fallback.',
    };
  }

  return {
    statusCode: 502,
    retryAfterSec: 60,
    message: rawMessage || 'Failed to generate battle voice.',
  };
}

async function generateBattleVoice(kind: BattleVoiceKind): Promise<string> {
  const existing = cachedVoices.get(kind);
  if (existing) return existing;

  const diskCached = readDiskCachedVoice(kind);
  if (diskCached) {
    cachedVoices.set(kind, diskCached);
    return diskCached;
  }

  if (Date.now() < quotaCooldownUntil) {
    const remainingSec = Math.ceil((quotaCooldownUntil - Date.now()) / 1000);
    const err = new Error(
      `Speech API quota cooldown active (${remainingSec}s remaining).`
    ) as Error & { status?: number; retryAfterSec?: number };
    err.status = 429;
    err.retryAfterSec = remainingSec;
    throw err;
  }

  const pending = inFlightVoices.get(kind);
  if (pending) return pending;

  const spec = VOICE_PROMPTS[kind];
  const promise = (async () => {
    const response = await ttsAi.models.generateContent({
      model: TTS_MODEL,
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: spec.text,
              speechMetadata: {
                style: spec.style,
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: spec.voiceName },
          },
        },
      },
    });

    const base64Audio =
      response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      throw new Error('Speech model returned no audio payload.');
    }

    cachedVoices.set(kind, base64Audio);
    writeDiskCachedVoice(kind, base64Audio);
    return base64Audio;
  })();

  inFlightVoices.set(kind, promise);
  try {
    return await promise;
  } finally {
    inFlightVoices.delete(kind);
  }
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/voice/:kind', async (req, res) => {
    const rawKind = req.params.kind;
    if (
      rawKind !== 'domain-expansion' &&
      rawKind !== 'victory' &&
      rawKind !== 'defeat'
    ) {
      res.status(400).json({ error: 'Unknown voice cue requested.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
      return;
    }

    try {
      const audioBase64 = await generateBattleVoice(rawKind);
      res.json({ audioBase64, mimeType: 'audio/wav' });
    } catch (err) {
      const info = extractApiErrorInfo(err);
      if (info.statusCode === 429) {
        const retrySec =
          typeof err === 'object' &&
          err !== null &&
          'retryAfterSec' in err &&
          typeof (err as { retryAfterSec?: unknown }).retryAfterSec === 'number'
            ? (err as { retryAfterSec: number }).retryAfterSec
            : info.retryAfterSec;
        quotaCooldownUntil = Math.max(
          quotaCooldownUntil,
          Date.now() + retrySec * 1000
        );
        res.setHeader('Retry-After', String(retrySec));
        res.status(429).json({
          error: info.message,
          retryAfterSec: retrySec,
        });
        return;
      }

      console.warn(`Voice generation warning (${rawKind}):`, info.message);
      res.status(info.statusCode).json({ error: info.message });
    }
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();

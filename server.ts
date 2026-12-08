import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawn } from 'child_process';
import dotenv from 'dotenv';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const DATA_DIR = path.resolve(__dirname, 'data');
const BETA_FILE = path.resolve(DATA_DIR, 'beta-testing.json');

interface StoredBetaSession {
  sessionId: string;
  startedAt: string;
  language: string;
  interactionSeconds: number;
  customizationsCount: number;
  aiRequestsCount: number;
  successfulCodeApplies: number;
  usedAdvancedMode: boolean;
  tutorialsCompleted: number;
  highestLevelReached: number;
  highestScore: number;
}

interface StoredBetaFeedback {
  sessionId: string;
  submittedAt: string;
  easeOfUse: number;
  gameFun: number;
  aiHelpfulness: number;
  codingUnderstanding: number;
  isttsInterest: number;
  notes: string;
}

interface BetaStore {
  sessions: Record<string, StoredBetaSession>;
  feedbacks: StoredBetaFeedback[];
}

function ensureSafeBetaPath(): string {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const resolved = path.resolve(DATA_DIR, 'beta-testing.json');
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid data storage path');
  }
  return resolved;
}

function readBetaStore(): BetaStore {
  try {
    const filePath = ensureSafeBetaPath();
    if (!fs.existsSync(filePath)) {
      return { sessions: {}, feedbacks: [] };
    }
    const raw = fs.readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<BetaStore>;
    return {
      sessions: parsed.sessions && typeof parsed.sessions === 'object' ? parsed.sessions : {},
      feedbacks: Array.isArray(parsed.feedbacks) ? parsed.feedbacks : [],
    };
  } catch {
    return { sessions: {}, feedbacks: [] };
  }
}

function writeBetaStore(store: BetaStore) {
  const filePath = ensureSafeBetaPath();
  fs.writeFileSync(filePath, JSON.stringify(store, null, 2), 'utf-8');
}

function clampRating(val: unknown): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return 5;
  return Math.min(5, Math.max(1, Math.round(num)));
}

function csvSafeCell(value: string | number | boolean): string {
  const str = String(value);
  // Prevent CSV formula injection
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

const aiClient = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

let geminiTtsCooldownUntil = 0;

function shapeMaleVoiceMp3(inputBuffer: Buffer): Promise<Buffer> {
  return new Promise((resolve) => {
    const ff = spawn(
      'ffmpeg',
      [
        '-y',
        '-f',
        'mp3',
        '-i',
        'pipe:0',
        '-af',
        'rubberband=pitch=0.77:tempo=1.03:transients=smooth:smoothing=on:formant=shifted,equalizer=f=175:width_type=o:width=1.4:g=2.5,equalizer=f=3200:width_type=o:width=1.5:g=1.5',
        '-b:a',
        '64k',
        '-f',
        'mp3',
        'pipe:1',
      ],
      { shell: false }
    );

    const outChunks: Buffer[] = [];
    let settled = false;
    const finish = (buf: Buffer) => {
      if (!settled) {
        settled = true;
        resolve(buf);
      }
    };

    const timer = setTimeout(() => {
      ff.kill();
      finish(inputBuffer);
    }, 4000);

    ff.stdout.on('data', (chunk: Buffer) => outChunks.push(chunk));
    ff.on('error', () => {
      clearTimeout(timer);
      finish(inputBuffer);
    });
    ff.on('close', (code) => {
      clearTimeout(timer);
      if (code === 0 && outChunks.length > 0) {
        finish(Buffer.concat(outChunks));
      } else {
        finish(inputBuffer);
      }
    });

    ff.stdin.write(inputBuffer);
    ff.stdin.end();
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, aiConfigured: Boolean(aiClient) });
  });

  // Realistic Male Indonesian/English TTS endpoint (Gemini Charon neural -> ffmpeg male-shaped fallback)
  app.get('/api/tts', async (req, res) => {
    const rawText = typeof req.query.text === 'string' ? req.query.text.trim() : '';
    const lang = req.query.lang === 'en' ? 'en' : 'id';
    const text = rawText.slice(0, 200);

    if (!text) {
      res.status(400).json({ error: 'Missing text parameter' });
      return;
    }

    // Tier 1: Gemini Neural Male Voice ('Charon') when billing-enabled API key is available
    if (aiClient && Date.now() > geminiTtsCooldownUntil) {
      try {
        const ttsRes = await aiClient.models.generateContent({
          model: 'gemini-3.8-flash-lite-tts',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text,
                  speechMetadata: {
                    style:
                      lang === 'id'
                        ? 'Warm, friendly, articulate Indonesian male coding mentor'
                        : 'Warm, friendly, articulate English male coding mentor',
                  },
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: 'Charon' },
              },
            },
          },
        });

        const base64Wav =
          ttsRes.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (base64Wav) {
          const wavBuf = Buffer.from(base64Wav, 'base64');
          res.setHeader('Content-Type', 'audio/wav');
          res.setHeader('Cache-Control', 'public, max-age=3600');
          res.send(wavBuf);
          return;
        }
      } catch {
        // Cooldown for 5 minutes if project lacks billing/quota so fallback stays instant
        geminiTtsCooldownUntil = Date.now() + 5 * 60 * 1000;
      }
    }

    // Tier 2: Crisp Indonesian/English speech + ffmpeg rubberband male vocal shaping
    try {
      const ttsUrl = new URL('https://translate.google.com/translate_tts');
      ttsUrl.searchParams.set('ie', 'UTF-8');
      ttsUrl.searchParams.set('client', 'tw-ob');
      ttsUrl.searchParams.set('tl', lang);
      ttsUrl.searchParams.set('q', text);

      const upstream = await fetch(ttsUrl.toString(), {
        headers: {
          'User-Agent': 'Mozilla/5.0',
          Referer: 'https://translate.google.com/',
        },
      });

      if (!upstream.ok) {
        res.status(502).json({ error: 'TTS upstream unavailable' });
        return;
      }

      const rawMp3 = Buffer.from(await upstream.arrayBuffer());
      const maleMp3 = await shapeMaleVoiceMp3(rawMp3);
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.send(maleMp3);
    } catch {
      res.status(502).json({ error: 'Failed to synthesize TTS audio' });
    }
  });

  // AI Coding Mentor endpoint powered by Google Gemini
  app.post('/api/ai/mentor', async (req, res) => {
    const body = req.body as {
      prompt?: unknown;
      currentCode?: unknown;
      previousCode?: unknown;
      language?: unknown;
      mode?: unknown;
    };

    const prompt = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, 800) : '';
    const currentCode =
      typeof body.currentCode === 'string' ? body.currentCode.slice(0, 12000) : '';
    const previousCode =
      typeof body.previousCode === 'string' ? body.previousCode.slice(0, 12000) : '';
    const lang = body.language === 'en' ? 'en' : 'id';
    const mode = typeof body.mode === 'string' ? body.mode : 'chat';

    if (!prompt || !currentCode) {
      res.status(400).json({ error: 'Missing prompt or currentCode' });
      return;
    }

    if (!aiClient) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server.',
      });
      return;
    }

    try {
      const systemInstruction = `You are Eagle Bot, a friendly, warm, educational Robot Eagle AI Coding Mentor at the Informatika iSTTS (Institut Sains dan Teknologi Terpadu Surabaya) promotional booth.
Respond in ${lang === 'id' ? 'Bahasa Indonesia (warm, clear, encouraging for high school students and booth visitors)' : 'English (warm, clear, encouraging for students and booth visitors)'}.
You help visitors understand and modify a real JavaScript configuration & hook script controlling a 2D tropical platformer game.

Editable variables inside \`gameConfig\`:
- playerSpeed (number 2..14)
- jumpForce (number 6..24)
- gravity (number 0.15..1.5)
- canFly (boolean)
- worldTheme ("tropical" | "snow" | "sunset")
- characterColor (hex color string)
- sharksInOcean (boolean)
- allPlatformsMoving (boolean)
- enemyCount (number 0..14)
- collectibleSpawnRate (number 0.2..2.5)
- gameDifficulty (1 | 2 | 3)
- switches: { dayNight, rain, tropicalStorm, fog, waterfall, movingPlatforms, doubleJump, infiniteHealth, enemySpawn, collectibles, speedBoost, underwaterMode, characterGlow, particles, backgroundAnimation, music, sfx }
- Functions: onUpdate(player, world) and onJump(player)

Mode requested: "${mode}".
- If mode is "chat" or "show_how", and the user asks to change the game, provide the COMPLETE updated JavaScript file in \`proposedCode\` (preserving all properties and functions without using window/document/fetch/eval).
- If mode is "explain", "why_changed", "teach_concept", or "challenge", set \`proposedCode\` to null and teach clearly using \`highlightedLines\` (1-based line numbers from currentCode) and 1-2 short \`tutorials\` bubbles.
- Always explain the variables, programming logic, and gameplay impact clearly so the visitor learns real coding concepts.`;

      const userPrompt = `Current JavaScript Code (with 1-based line numbers):
${currentCode
  .split('\n')
  .map((line, i) => `${i + 1}: ${line}`)
  .join('\n')}

${previousCode && mode === 'why_changed' ? `Previous Code:\n${previousCode}\n` : ''}
Visitor Request (${mode}): "${prompt}"`;

      const response = await aiClient.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: userPrompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              explanation: { type: Type.STRING },
              variablesExplained: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              logicExplained: { type: Type.STRING },
              gameplayImpact: { type: Type.STRING },
              proposedCode: { type: Type.STRING, nullable: true },
              highlightedLines: {
                type: Type.ARRAY,
                items: { type: Type.INTEGER },
              },
              tutorials: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    line: { type: Type.INTEGER },
                    title: { type: Type.STRING },
                    message: { type: Type.STRING },
                    actionHint: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText) as Record<string, unknown>;

      res.json({
        isDemoFallback: false,
        proposal: {
          explanation:
            typeof parsed.explanation === 'string'
              ? parsed.explanation
              : 'Perubahan siap dijelaskan!',
          variablesExplained: Array.isArray(parsed.variablesExplained)
            ? parsed.variablesExplained.map(String)
            : [],
          logicExplained:
            typeof parsed.logicExplained === 'string' ? parsed.logicExplained : '',
          gameplayImpact:
            typeof parsed.gameplayImpact === 'string' ? parsed.gameplayImpact : '',
          proposedCode:
            typeof parsed.proposedCode === 'string' && parsed.proposedCode.trim().length > 20
              ? parsed.proposedCode
              : null,
          highlightedLines: Array.isArray(parsed.highlightedLines)
            ? parsed.highlightedLines.map(Number).filter((n) => Number.isFinite(n) && n > 0)
            : [1],
          tutorials: Array.isArray(parsed.tutorials) ? parsed.tutorials : [],
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const isPermissionDenied =
        msg.includes('403') ||
        msg.includes('PERMISSION_DENIED') ||
        msg.toLowerCase().includes('free tier is not available') ||
        msg.toLowerCase().includes('billing');
      const isInvalidKey =
        msg.includes('API_KEY_INVALID') || msg.includes('API key not valid');
      const isRateLimited =
        msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED');

      if (isPermissionDenied) {
        console.warn('Gemini API billing/permission notice: project requires a billing-enabled API key in Settings > Secrets.');
        res.status(403).json({
          code: 'BILLING_REQUIRED',
          error:
            lang === 'id'
              ? 'Proyek Gemini API memerlukan billing aktif / API key berbayar di panel Settings > Secrets. Mode Demo Offline aktif agar booth tetap berjalan.'
              : 'The Gemini API project requires an active billing-enabled API key in Settings > Secrets. Offline Demo Mode is active so the booth keeps working.',
        });
        return;
      }

      if (isInvalidKey) {
        console.warn('Gemini API key notice: invalid or missing API key.');
        res.status(400).json({
          code: 'API_KEY_INVALID',
          error:
            lang === 'id'
              ? 'API key Gemini tidak valid. Silakan periksa di Settings > Secrets.'
              : 'Invalid Gemini API key. Please check Settings > Secrets.',
        });
        return;
      }

      if (isRateLimited) {
        console.warn('Gemini API quota notice: rate limit reached.');
        res.status(429).json({
          code: 'RATE_LIMITED',
          error:
            lang === 'id'
              ? 'Kuota Gemini API sementara tercapai. Mode Demo Offline aktif.'
              : 'Gemini API quota temporarily reached. Offline Demo Mode active.',
        });
        return;
      }

      console.warn('Gemini mentor upstream error:', msg);
      res.status(502).json({
        code: 'UPSTREAM_ERROR',
        error:
          lang === 'id'
            ? 'Layanan Gemini AI sedang tidak terjangkau. Mode Demo Offline aktif.'
            : 'Unable to reach Gemini AI service right now. Offline Demo Mode active.',
      });
    }
  });

  // Beta Session Telemetry Sync
  app.post('/api/beta/session', (req, res) => {
    const b = req.body as Partial<StoredBetaSession>;
    if (!b || typeof b.sessionId !== 'string' || !b.sessionId.trim()) {
      res.status(400).json({ error: 'Invalid sessionId' });
      return;
    }

    const sessionId = b.sessionId.trim().slice(0, 64);
    const store = readBetaStore();

    store.sessions[sessionId] = {
      sessionId,
      startedAt: typeof b.startedAt === 'string' ? b.startedAt.slice(0, 40) : new Date().toISOString(),
      language: b.language === 'en' ? 'en' : 'id',
      interactionSeconds: Math.max(0, Math.min(86400, Math.round(Number(b.interactionSeconds) || 0))),
      customizationsCount: Math.max(0, Math.round(Number(b.customizationsCount) || 0)),
      aiRequestsCount: Math.max(0, Math.round(Number(b.aiRequestsCount) || 0)),
      successfulCodeApplies: Math.max(0, Math.round(Number(b.successfulCodeApplies) || 0)),
      usedAdvancedMode: Boolean(b.usedAdvancedMode),
      tutorialsCompleted: Math.max(0, Math.round(Number(b.tutorialsCompleted) || 0)),
      highestLevelReached: Math.max(1, Math.min(10, Math.round(Number(b.highestLevelReached) || 1))),
      highestScore: Math.max(0, Math.round(Number(b.highestScore) || 0)),
    };

    writeBetaStore(store);
    res.json({ ok: true });
  });

  // Beta Visitor 1-5 Feedback Submission (no PII stored without explicit consent)
  app.post('/api/beta/feedback', (req, res) => {
    const b = req.body as {
      sessionId?: unknown;
      easeOfUse?: unknown;
      gameFun?: unknown;
      aiHelpfulness?: unknown;
      codingUnderstanding?: unknown;
      isttsInterest?: unknown;
      consentToShareNotes?: unknown;
      notes?: unknown;
    };

    const sessionId =
      typeof b.sessionId === 'string' && b.sessionId.trim()
        ? b.sessionId.trim().slice(0, 64)
        : `anon_${Date.now()}`;

    const consent = Boolean(b.consentToShareNotes);
    const notes =
      consent && typeof b.notes === 'string' ? b.notes.trim().slice(0, 280) : '';

    const store = readBetaStore();
    store.feedbacks.push({
      sessionId,
      submittedAt: new Date().toISOString(),
      easeOfUse: clampRating(b.easeOfUse),
      gameFun: clampRating(b.gameFun),
      aiHelpfulness: clampRating(b.aiHelpfulness),
      codingUnderstanding: clampRating(b.codingUnderstanding),
      isttsInterest: clampRating(b.isttsInterest),
      notes,
    });
    writeBetaStore(store);
    res.json({ ok: true });
  });

  // Beta Summary Metrics
  app.get('/api/beta/summary', (_req, res) => {
    const store = readBetaStore();
    const sessions = Object.values(store.sessions);
    const feedbacks = store.feedbacks;

    const totalSessions = sessions.length;
    const totalCustomizations = sessions.reduce((s, x) => s + x.customizationsCount, 0);
    const totalAiRequests = sessions.reduce((s, x) => s + x.aiRequestsCount, 0);
    const totalSuccessfulCodeApplies = sessions.reduce((s, x) => s + x.successfulCodeApplies, 0);
    const advancedModeUsers = sessions.filter((x) => x.usedAdvancedMode).length;
    const totalTutorialsCompleted = sessions.reduce((s, x) => s + x.tutorialsCompleted, 0);
    const averageInteractionSeconds =
      totalSessions > 0
        ? Math.round(sessions.reduce((s, x) => s + x.interactionSeconds, 0) / totalSessions)
        : 0;

    const avg = (key: keyof Pick<StoredBetaFeedback, 'easeOfUse' | 'gameFun' | 'aiHelpfulness' | 'codingUnderstanding' | 'isttsInterest'>) => {
      if (feedbacks.length === 0) return 0;
      const sum = feedbacks.reduce((acc, f) => acc + f[key], 0);
      return Number((sum / feedbacks.length).toFixed(2));
    };

    res.json({
      totalSessions,
      totalCustomizations,
      totalAiRequests,
      totalSuccessfulCodeApplies,
      advancedModeUsers,
      totalTutorialsCompleted,
      averageInteractionSeconds,
      averageRatings: {
        easeOfUse: avg('easeOfUse'),
        gameFun: avg('gameFun'),
        aiHelpfulness: avg('aiHelpfulness'),
        codingUnderstanding: avg('codingUnderstanding'),
        isttsInterest: avg('isttsInterest'),
      },
      feedbackCount: feedbacks.length,
    });
  });

  // CSV Export of Booth Beta Testing Data
  app.get('/api/beta/export.csv', (_req, res) => {
    const store = readBetaStore();
    const feedbackBySession = new Map<string, StoredBetaFeedback>();
    for (const fb of store.feedbacks) {
      feedbackBySession.set(fb.sessionId, fb);
    }

    const headers = [
      'sessionId',
      'startedAt',
      'language',
      'interactionSeconds',
      'customizationsCount',
      'aiRequestsCount',
      'successfulCodeApplies',
      'usedAdvancedMode',
      'tutorialsCompleted',
      'highestLevelReached',
      'highestScore',
      'easeOfUse',
      'gameFun',
      'aiHelpfulness',
      'codingUnderstanding',
      'isttsInterest',
      'notes',
    ];

    const rows = [headers.join(',')];
    const seenSessions = new Set<string>();

    for (const s of Object.values(store.sessions)) {
      seenSessions.add(s.sessionId);
      const fb = feedbackBySession.get(s.sessionId);
      rows.push(
        [
          csvSafeCell(s.sessionId),
          csvSafeCell(s.startedAt),
          csvSafeCell(s.language),
          csvSafeCell(s.interactionSeconds),
          csvSafeCell(s.customizationsCount),
          csvSafeCell(s.aiRequestsCount),
          csvSafeCell(s.successfulCodeApplies),
          csvSafeCell(s.usedAdvancedMode),
          csvSafeCell(s.tutorialsCompleted),
          csvSafeCell(s.highestLevelReached),
          csvSafeCell(s.highestScore),
          csvSafeCell(fb ? fb.easeOfUse : ''),
          csvSafeCell(fb ? fb.gameFun : ''),
          csvSafeCell(fb ? fb.aiHelpfulness : ''),
          csvSafeCell(fb ? fb.codingUnderstanding : ''),
          csvSafeCell(fb ? fb.isttsInterest : ''),
          csvSafeCell(fb ? fb.notes : ''),
        ].join(',')
      );
    }

    for (const fb of store.feedbacks) {
      if (seenSessions.has(fb.sessionId)) continue;
      rows.push(
        [
          csvSafeCell(fb.sessionId),
          csvSafeCell(fb.submittedAt),
          csvSafeCell('id'),
          csvSafeCell(0),
          csvSafeCell(0),
          csvSafeCell(0),
          csvSafeCell(0),
          csvSafeCell(false),
          csvSafeCell(0),
          csvSafeCell(1),
          csvSafeCell(0),
          csvSafeCell(fb.easeOfUse),
          csvSafeCell(fb.gameFun),
          csvSafeCell(fb.aiHelpfulness),
          csvSafeCell(fb.codingUnderstanding),
          csvSafeCell(fb.isttsInterest),
          csvSafeCell(fb.notes),
        ].join(',')
      );
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="istts_booth_beta_testing.csv"'
    );
    res.send(rows.join('\n'));
  });

  // Vite Dev Middleware or Static Production Build
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`iSTTS Tropical CodeQuest server running on http://0.0.0.0:${PORT}`);
    console.log(`Beta data path: ${BETA_FILE}`);
  });
}

startServer();

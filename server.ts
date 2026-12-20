import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import express, { NextFunction, Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { ALLOWED_LANGUAGES, DESIGN_PATTERNS } from './shared/patterns.ts';
import { buildOpenApiSpec } from './shared/openapi.ts';

// Load .env.local first (if present), then .env
dotenv.config({ path: '.env.local' });
dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const RATE_LIMIT_MAX = 20;
const RATE_LIMIT_WINDOW_MS = 60_000;
const MAX_CODE_LENGTH = 6000;
const MAX_PROBLEM_LENGTH = 2000;

const GEMINI_MODEL = 'gemini-3.5-flash-lite';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

// Consistent JSON error helper
function sendError(res: Response, status: number, code: string, message: string) {
  return res.status(status).json({
    error: { code, message },
  });
}

// Parse valid API keys from environment
function getValidApiKeys(): string[] {
  const raw = process.env.API_KEYS || '';
  return raw
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean);
}

// Constant-time string comparison to avoid timing leaks
function secureEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function isValidApiKey(candidate: string): boolean {
  const keys = getValidApiKeys();
  const demoKey = (process.env.DEMO_API_KEY || '').trim();
  const allowed = demoKey ? [...keys, demoKey] : keys;
  let matched = false;
  for (const key of allowed) {
    if (secureEquals(candidate, key)) {
      matched = true;
    }
  }
  return matched;
}

// In-memory sliding-window rate limiter (20 requests / minute per bucket)
const rateBuckets = new Map<string, number[]>();

function checkRateLimit(bucketKey: string): { allowed: boolean; retryAfterSeconds: number; remaining: number } {
  const now = Date.now();
  const cutoff = now - RATE_LIMIT_WINDOW_MS;
  const timestamps = (rateBuckets.get(bucketKey) || []).filter((t) => t > cutoff);

  if (timestamps.length >= RATE_LIMIT_MAX) {
    const oldest = timestamps[0];
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - now) / 1000));
    rateBuckets.set(bucketKey, timestamps);
    return { allowed: false, retryAfterSeconds, remaining: 0 };
  }

  timestamps.push(now);
  rateBuckets.set(bucketKey, timestamps);
  return {
    allowed: true,
    retryAfterSeconds: 0,
    remaining: Math.max(0, RATE_LIMIT_MAX - timestamps.length),
  };
}

// Zod validation schemas
const languageSchema = z.enum(ALLOWED_LANGUAGES);

const identifySchema = z.object({
  code: z
    .string()
    .trim()
    .min(5, 'Please paste a little more code so we can analyze it.')
    .max(MAX_CODE_LENGTH, `Code must be ${MAX_CODE_LENGTH} characters or fewer.`),
  language: languageSchema,
});

const recommendSchema = z.object({
  problem: z
    .string()
    .trim()
    .min(10, 'Please describe your problem in a short sentence or two.')
    .max(MAX_PROBLEM_LENGTH, `Problem description must be ${MAX_PROBLEM_LENGTH} characters or fewer.`),
  language: languageSchema.optional().default('Python'),
});

const antipatternSchema = z.object({
  code: z
    .string()
    .trim()
    .min(5, 'Please paste a little more code so we can inspect it.')
    .max(MAX_CODE_LENGTH, `Code must be ${MAX_CODE_LENGTH} characters or fewer.`),
  language: languageSchema,
});

const refactorSchema = z.object({
  code: z
    .string()
    .trim()
    .min(5, 'Please paste a little more code to refactor.')
    .max(MAX_CODE_LENGTH, `Code must be ${MAX_CODE_LENGTH} characters or fewer.`),
  language: languageSchema,
  pattern: z
    .string()
    .trim()
    .min(2, 'Please provide the design pattern name.')
    .max(100, 'Pattern name is too long.'),
});

// Safe JSON parser helper
function extractJsonObject(raw: string): Record<string, unknown> | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const tryParse = (text: string): Record<string, unknown> | null => {
    try {
      const parsed = JSON.parse(text);
      return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : null;
    } catch {
      return null;
    }
  };

  const direct = tryParse(trimmed);
  if (direct) return direct;

  // Strip markdown fences if the model included them
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const fromFenced = tryParse(unfenced);
  if (fromFenced) return fromFenced;

  // Extract outermost JSON object if extra prose surrounded it
  const start = unfenced.indexOf('{');
  const end = unfenced.lastIndexOf('}');
  if (start !== -1 && end > start) {
    return tryParse(unfenced.slice(start, end + 1));
  }

  return null;
}

function normalizePercentage(value: unknown): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return 0;
  const scaled = num <= 1 ? num * 100 : num;
  return Math.max(0, Math.min(100, Math.round(scaled)));
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTransientUpstreamError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  const status =
    typeof err === 'object' && err && 'status' in err
      ? Number((err as { status: unknown }).status)
      : NaN;
  if (status === 429 && /per day/i.test(msg)) return false;
  if (status === 500 || status === 502 || status === 503 || status === 504) return true;
  if (/ECONNRESET|ETIMEDOUT|fetch failed|UNAVAILABLE|temporarily unavailable/i.test(msg)) return true;
  return false;
}

// Call Gemini Interactions API expecting strict JSON, retrying once on invalid JSON or transient errors
async function callGeminiJson(params: {
  systemInstruction: string;
  prompt: string;
  schema: Record<string, unknown>;
}): Promise<Record<string, unknown>> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY_MISSING');
  }

  let lastRaw = '';
  for (let attempt = 0; attempt < 2; attempt++) {
    const inputPrompt =
      attempt === 0
        ? params.prompt
        : `${params.prompt}\n\nIMPORTANT: Return ONLY a single valid JSON object matching the schema with no markdown fences or extra text.`;

    try {
      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        system_instruction: params.systemInstruction,
        input: inputPrompt,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: params.schema,
        },
        store: false,
      });

      lastRaw = interaction.output_text || '';
      const parsed = extractJsonObject(lastRaw);
      if (parsed) return parsed;
    } catch (err) {
      if (attempt === 0 && isTransientUpstreamError(err)) {
        await sleep(700);
        continue;
      }
      throw err;
    }
  }

  throw new Error(`INVALID_AI_JSON:${lastRaw.slice(0, 120)}`);
}

// Shared analysis handlers (used by both /api/v1/* and same-origin /api/internal/*)
async function handleIdentify(body: unknown, res: Response) {
  const parsed = identifySchema.safeParse(body);
  if (!parsed.success) {
    return sendError(res, 400, 'INVALID_INPUT', parsed.error.issues[0]?.message || 'Invalid request input.');
  }

  const { code, language } = parsed.data;
  const schema = {
    type: 'object',
    properties: {
      pattern: { type: 'string' },
      category: { type: 'string', enum: ['Creational', 'Structural', 'Behavioral', 'None'] },
      confidence: { type: 'integer', description: 'Percentage from 0 to 100 (for example 95, not 0.95).' },
      summary: { type: 'string' },
      why: { type: 'string' },
      keyClues: { type: 'array', items: { type: 'string' } },
      mermaid: { type: 'string' },
    },
    required: ['pattern', 'category', 'confidence', 'summary', 'why', 'keyClues', 'mermaid'],
  };

  const result = await callGeminiJson({
    systemInstruction:
      'You are PatternPilot, a friendly programming tutor helping students spot software design patterns. Avoid heavy jargon and explain any technical term in one short line. Return strict JSON. For "confidence", return an integer from 0 to 100. For "mermaid", return a short, valid multi-line Mermaid classDiagram (starting with "classDiagram\\n", with each class/method/relation on its own line separated by \\n), simple class names, no special symbols, and no backticks; keep it under 12 lines.',
    prompt: `Analyze this ${language} code and identify the main software design pattern (or "No clear pattern" with category "None" if none applies):\n\n${code}`,
    schema,
  });

  const confidence = normalizePercentage(result.confidence);
  const keyClues = Array.isArray(result.keyClues)
    ? result.keyClues.map((c) => String(c))
    : [];
  return res.status(200).json({
    pattern: String(result.pattern || 'No clear pattern'),
    category: String(result.category || 'None'),
    confidence,
    summary: String(result.summary || ''),
    why: String(result.why || ''),
    keyClues,
    mermaid: typeof result.mermaid === 'string' ? result.mermaid : '',
    language,
  });
}

async function handleRecommend(body: unknown, res: Response) {
  const parsed = recommendSchema.safeParse(body);
  if (!parsed.success) {
    return sendError(res, 400, 'INVALID_INPUT', parsed.error.issues[0]?.message || 'Invalid request input.');
  }

  const { problem, language } = parsed.data;
  const schema = {
    type: 'object',
    properties: {
      recommendations: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            pattern: { type: 'string' },
            category: { type: 'string', enum: ['Creational', 'Structural', 'Behavioral'] },
            fitScore: { type: 'integer', description: 'Fit percentage from 0 to 100 (for example 95, not 0.95 or 9.5).' },
            whyItFits: { type: 'string' },
            whenNotToUse: { type: 'string' },
            exampleCode: { type: 'string' },
          },
          required: ['pattern', 'category', 'fitScore', 'whyItFits', 'whenNotToUse', 'exampleCode'],
        },
      },
      mermaid: { type: 'string' },
      beginnerTip: { type: 'string' },
    },
    required: ['recommendations', 'mermaid', 'beginnerTip'],
  };

  const result = await callGeminiJson({
    systemInstruction:
      'You are PatternPilot, a friendly tutor helping beginners pick the right software design pattern. Recommend 1 to 2 best-fitting Gang of Four patterns. Use simple everyday English. For "fitScore", always return an integer percentage from 0 to 100 (such as 95). Format exampleCode with proper indentation and newlines (\\n) so it reads like real well-formatted source code, never on one single line. For "mermaid", return a simple valid multi-line Mermaid classDiagram (each class, member, and arrow on its own line separated by \\n), under 12 lines, no backticks.',
    prompt: `A student described this problem:\n"${problem}"\n\nPlease recommend the best design pattern(s) and write example code in ${language}.`,
    schema,
  });

  const rawRecs = Array.isArray(result.recommendations) ? result.recommendations : [];
  const recommendations = rawRecs.map((rec) => {
    const r = typeof rec === 'object' && rec !== null ? (rec as Record<string, unknown>) : {};
    return {
      pattern: String(r.pattern || ''),
      category: String(r.category || 'Behavioral'),
      fitScore: normalizePercentage(r.fitScore),
      whyItFits: String(r.whyItFits || ''),
      whenNotToUse: String(r.whenNotToUse || ''),
      exampleCode: String(r.exampleCode || ''),
    };
  });

  return res.status(200).json({
    recommendations,
    mermaid: typeof result.mermaid === 'string' ? result.mermaid : '',
    beginnerTip: typeof result.beginnerTip === 'string' ? result.beginnerTip : '',
    language,
  });
}

async function handleAntipatterns(body: unknown, res: Response) {
  const parsed = antipatternSchema.safeParse(body);
  if (!parsed.success) {
    return sendError(res, 400, 'INVALID_INPUT', parsed.error.issues[0]?.message || 'Invalid request input.');
  }

  const { code, language } = parsed.data;
  const schema = {
    type: 'object',
    properties: {
      summary: { type: 'string' },
      issues: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            severity: { type: 'string', enum: ['low', 'medium', 'high'] },
            explanation: { type: 'string' },
            fixHint: { type: 'string' },
          },
          required: ['name', 'severity', 'explanation', 'fixHint'],
        },
      },
      suggestedPattern: { type: 'string' },
      suggestedCategory: { type: 'string', enum: ['Creational', 'Structural', 'Behavioral', 'None'] },
    },
    required: ['summary', 'issues', 'suggestedPattern', 'suggestedCategory'],
  };

  const result = await callGeminiJson({
    systemInstruction:
      'You are PatternPilot, a kind code reviewer teaching students how to clean up messy code. List 2 to 5 concrete bad habits (anti-patterns) found in the code using friendly, encouraging words. Severity must be "low", "medium", or "high". Suggest the single most helpful design pattern for cleaning it up.',
    prompt: `Inspect this ${language} code for anti-patterns and bad habits:\n\n${code}`,
    schema,
  });

  const rawIssues = Array.isArray(result.issues) ? result.issues : [];
  const issues = rawIssues.map((issue) => {
    const i = typeof issue === 'object' && issue !== null ? (issue as Record<string, unknown>) : {};
    const sev = String(i.severity || 'medium').toLowerCase();
    return {
      name: String(i.name || 'Code smell'),
      severity: sev === 'low' || sev === 'high' ? sev : 'medium',
      explanation: String(i.explanation || ''),
      fixHint: String(i.fixHint || ''),
    };
  });

  return res.status(200).json({
    summary: String(result.summary || ''),
    issues,
    suggestedPattern: String(result.suggestedPattern || ''),
    suggestedCategory: String(result.suggestedCategory || 'None'),
    language,
  });
}

async function handleRefactor(body: unknown, res: Response) {
  const parsed = refactorSchema.safeParse(body);
  if (!parsed.success) {
    return sendError(res, 400, 'INVALID_INPUT', parsed.error.issues[0]?.message || 'Invalid request input.');
  }

  const { code, language, pattern } = parsed.data;
  const schema = {
    type: 'object',
    properties: {
      refactoredCode: { type: 'string' },
      changesSummary: { type: 'array', items: { type: 'string' } },
      mermaid: { type: 'string' },
    },
    required: ['refactoredCode', 'changesSummary', 'mermaid'],
  };

  const result = await callGeminiJson({
    systemInstruction:
      'You are PatternPilot, a friendly coding mentor. Rewrite the given messy code cleanly using the requested pattern or clean design principles. Format refactoredCode with proper indentation and newlines (\\n) so it reads like real clean source code, never on one line. For "mermaid", provide a short valid multi-line Mermaid classDiagram (each class, member, and arrow on its own line separated by \\n), under 12 lines, no backticks.',
    prompt: `Refactor this ${language} code using "${pattern}":\n\n${code}`,
    schema,
  });

  const changesSummary = Array.isArray(result.changesSummary)
    ? result.changesSummary.map((c) => String(c))
    : [];

  return res.status(200).json({
    refactoredCode: String(result.refactoredCode || ''),
    changesSummary,
    mermaid: typeof result.mermaid === 'string' ? result.mermaid : '',
    language,
    pattern,
  });
}

function handleGeminiRouteError(err: unknown, res: Response) {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg === 'GEMINI_API_KEY_MISSING') {
    return sendError(
      res,
      500,
      'AI_NOT_CONFIGURED',
      'The AI service is not set up yet. Please add GEMINI_API_KEY in Settings > Secrets.'
    );
  }
  if (/API_KEY_INVALID|PERMISSION_DENIED|\b403\b/i.test(msg)) {
    return sendError(
      res,
      500,
      'AI_KEY_INVALID',
      'The AI API key could not be verified. Please check GEMINI_API_KEY in Settings > Secrets.'
    );
  }
  if (/RESOURCE_EXHAUSTED|429|Rate limit/i.test(msg)) {
    const dailyCap = /per day/i.test(msg);
    return sendError(
      res,
      429,
      'AI_QUOTA_REACHED',
      dailyCap
        ? 'The free daily AI quota has been reached. Please try again later or attach a billing-enabled API key in Settings > Secrets.'
        : 'The AI service is busy right now. Please wait a few seconds and try again.'
    );
  }
  if (/NOT_FOUND|\b404\b/i.test(msg)) {
    return sendError(
      res,
      500,
      'AI_MODEL_ERROR',
      'The selected AI model is currently unavailable. Please try again shortly.'
    );
  }
  console.error('[PatternPilot API Error]', msg);
  return sendError(
    res,
    500,
    'AI_ERROR',
    'Could not finish analyzing that code right now. Please try again in a moment.'
  );
}

// Middleware: Public API CORS (allows external apps to call /api/v1/*)
function publicCors(req: Request, res: Response, next: NextFunction) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-api-key');
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  return next();
}

// Middleware: Require valid x-api-key + 20 req/min rate limit
function requireApiKey(req: Request, res: Response, next: NextFunction) {
  const apiKey = req.header('x-api-key')?.trim();
  if (!apiKey) {
    return sendError(
      res,
      401,
      'MISSING_API_KEY',
      'Please include your API key in the "x-api-key" header.'
    );
  }

  if (!isValidApiKey(apiKey)) {
    return sendError(
      res,
      403,
      'INVALID_API_KEY',
      'That API key is not valid. Double-check your "x-api-key" header and try again.'
    );
  }

  const limit = checkRateLimit(`key:${apiKey}`);
  res.setHeader('X-RateLimit-Limit', String(RATE_LIMIT_MAX));
  res.setHeader('X-RateLimit-Remaining', String(limit.remaining));

  if (!limit.allowed) {
    res.setHeader('Retry-After', String(limit.retryAfterSeconds));
    return sendError(
      res,
      429,
      'RATE_LIMIT_EXCEEDED',
      `You reached the limit of ${RATE_LIMIT_MAX} requests per minute. Please wait ${limit.retryAfterSeconds} seconds and try again.`
    );
  }

  return next();
}

// Middleware: Rate limit internal web demo requests per client IP (no API key exposed to browser)
function internalRateLimit(req: Request, res: Response, next: NextFunction) {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const limit = checkRateLimit(`web:${ip}`);
  if (!limit.allowed) {
    res.setHeader('Retry-After', String(limit.retryAfterSeconds));
    return sendError(
      res,
      429,
      'RATE_LIMIT_EXCEEDED',
      `You sent a lot of requests quickly! Please wait ${limit.retryAfterSeconds} seconds and try again.`
    );
  }
  return next();
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  // Handle malformed JSON bodies cleanly
  app.use((err: Error & { status?: number }, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError && err.status === 400) {
      return sendError(res, 400, 'INVALID_JSON', 'Request body must be valid JSON.');
    }
    return next(err);
  });

  // Public v1 router (CORS enabled)
  const v1 = express.Router();
  v1.use(publicCors);

  v1.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'PatternPilot API', version: '1.0.0' });
  });

  v1.get('/patterns', (_req, res) => {
    res.json({ count: DESIGN_PATTERNS.length, patterns: DESIGN_PATTERNS });
  });

  v1.get('/openapi.json', (req, res) => {
    const serverUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    res.json(buildOpenApiSpec(serverUrl));
  });

  v1.post('/identify', requireApiKey, async (req, res) => {
    try {
      await handleIdentify(req.body, res);
    } catch (err) {
      handleGeminiRouteError(err, res);
    }
  });

  v1.post('/recommend', requireApiKey, async (req, res) => {
    try {
      await handleRecommend(req.body, res);
    } catch (err) {
      handleGeminiRouteError(err, res);
    }
  });

  v1.post('/antipatterns', requireApiKey, async (req, res) => {
    try {
      await handleAntipatterns(req.body, res);
    } catch (err) {
      handleGeminiRouteError(err, res);
    }
  });

  v1.post('/refactor', requireApiKey, async (req, res) => {
    try {
      await handleRefactor(req.body, res);
    } catch (err) {
      handleGeminiRouteError(err, res);
    }
  });

  app.use('/api/v1', v1);

  // Same-origin internal endpoints for the website UI (uses DEMO_API_KEY server-side, never exposed)
  const internal = express.Router();
  internal.use(internalRateLimit);

  internal.post('/identify', async (req, res) => {
    try {
      await handleIdentify(req.body, res);
    } catch (err) {
      handleGeminiRouteError(err, res);
    }
  });

  internal.post('/recommend', async (req, res) => {
    try {
      await handleRecommend(req.body, res);
    } catch (err) {
      handleGeminiRouteError(err, res);
    }
  });

  internal.post('/antipatterns', async (req, res) => {
    try {
      await handleAntipatterns(req.body, res);
    } catch (err) {
      handleGeminiRouteError(err, res);
    }
  });

  internal.post('/refactor', async (req, res) => {
    try {
      await handleRefactor(req.body, res);
    } catch (err) {
      handleGeminiRouteError(err, res);
    }
  });

  app.use('/api/internal', internal);

  // Unknown API routes return consistent JSON 404
  app.use('/api', (_req, res) => {
    sendError(res, 404, 'NOT_FOUND', 'That API endpoint does not exist.');
  });

  // Frontend serving (Vite in dev, static dist in production)
  const distPath = path.resolve(process.cwd(), 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distPath);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PatternPilot server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

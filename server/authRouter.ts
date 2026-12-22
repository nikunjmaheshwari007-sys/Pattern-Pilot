import crypto from 'crypto';
import express, { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { ALLOWED_LANGUAGES } from '../shared/patterns';
import {
  getStore,
  hashPassword,
  issueSessionToken,
  normalizeEmail,
  revokeSessionToken,
  saveStore,
  toPublicUser,
  verifyPassword,
  verifySessionToken,
  type StoredUser,
} from './authStore';

interface AuthedRequest extends Request {
  authUser?: StoredUser;
  authJti?: string;
  authExp?: number;
}

function sendError(res: Response, status: number, code: string, message: string) {
  return res.status(status).json({
    error: { code, message },
  });
}

// Per-IP sliding-window rate limiter for auth endpoints
const authRateBuckets = new Map<string, number[]>();

function authRateLimit(max: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${req.path}:${ip}`;
    const now = Date.now();
    const list = (authRateBuckets.get(key) || []).filter((t) => t > now - windowMs);
    if (list.length >= max) {
      return sendError(
        res,
        429,
        'RATE_LIMIT_EXCEEDED',
        'Too many attempts. Please wait a minute and try again.'
      );
    }
    list.push(now);
    authRateBuckets.set(key, list);
    return next();
  };
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.header('authorization') || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return sendError(res, 401, 'UNAUTHORIZED', 'Please sign in to continue.');
  }
  const verified = verifySessionToken(match[1].trim());
  if (!verified) {
    return sendError(res, 401, 'INVALID_SESSION', 'Your session has expired. Please sign in again.');
  }
  req.authUser = verified.user;
  req.authJti = verified.jti;
  req.authExp = verified.exp;
  return next();
}

const registerSchema = z.object({
  name: z.string().trim().min(1, 'Enter your full name.').max(80, 'Name is too long.'),
  email: z.string().trim().min(3, 'Enter a valid email address.').max(254),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters.')
    .max(128, 'Password is too long.'),
});

const loginSchema = z.object({
  email: z.string().trim().min(3, 'Enter a valid email address.').max(254),
  password: z.string().min(1, 'Enter your password.').max(128),
});

const languageSchema = z.enum(ALLOWED_LANGUAGES);

const recommendationSchema = z.object({
  pattern: z.string().max(100),
  category: z.string().max(40),
  fitScore: z.number().min(0).max(100),
  whyItFits: z.string().max(3000),
  whenNotToUse: z.string().max(3000),
  exampleCode: z.string().max(12000),
});

const issueSchema = z.object({
  name: z.string().max(120),
  severity: z.enum(['low', 'medium', 'high']),
  explanation: z.string().max(1500),
  fixHint: z.string().max(600),
});

const analysisSchema = z.object({
  kind: z.enum(['identify', 'recommend', 'antipatterns', 'refactor']),
  title: z.string().min(1).max(120),
  language: languageSchema,
  inputText: z.string().min(1).max(6000),
  resultSummary: z.string().min(1).max(1500),
  resultPattern: z.string().max(100).optional(),
  resultCategory: z.string().max(40).optional(),
  confidence: z.number().min(0).max(100).optional(),
  why: z.string().max(3000).optional(),
  beginnerTip: z.string().max(600).optional(),
  outputCode: z.string().max(12000).optional(),
  mermaid: z.string().max(4000).optional(),
  keyClues: z.array(z.string().max(300)).max(12).optional(),
  recommendations: z.array(recommendationSchema).max(5).optional(),
  issues: z.array(issueSchema).max(12).optional(),
});

const bookmarkSchema = z.object({
  patternName: z.string().min(1).max(80),
  category: z.enum(['Creational', 'Structural', 'Behavioral']),
});

export function createAuthRouter() {
  const router = express.Router();

  router.post('/register', authRateLimit(20, 60_000), (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(
        res,
        400,
        'INVALID_INPUT',
        parsed.error.issues[0]?.message || 'Invalid registration details.'
      );
    }

    const email = normalizeEmail(parsed.data.email);
    if (!email) {
      return sendError(res, 400, 'INVALID_EMAIL', 'Enter a valid email address.');
    }

    const store = getStore();
    if (store.users.some((u) => u.email === email)) {
      return sendError(res, 409, 'EMAIL_EXISTS', 'An account with this email already exists.');
    }

    const nowIso = new Date().toISOString();
    const user: StoredUser = {
      id: `em_${crypto.randomBytes(12).toString('hex')}`,
      email,
      name: parsed.data.name,
      passwordHash: hashPassword(parsed.data.password),
      preferredLanguage: 'Python',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    store.users.push(user);
    saveStore();

    const token = issueSessionToken(user);
    return res.status(201).json({
      token,
      user: toPublicUser(user),
    });
  });

  router.post('/login', authRateLimit(25, 60_000), (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(
        res,
        400,
        'INVALID_INPUT',
        parsed.error.issues[0]?.message || 'Invalid sign-in details.'
      );
    }

    const email = normalizeEmail(parsed.data.email);
    if (!email) {
      return sendError(res, 400, 'INVALID_EMAIL', 'Enter a valid email address.');
    }

    const store = getStore();
    const user = store.users.find((u) => u.email === email);
    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      return sendError(res, 401, 'INVALID_CREDENTIALS', 'Incorrect email or password.');
    }

    const token = issueSessionToken(user);
    return res.status(200).json({
      token,
      user: toPublicUser(user),
    });
  });

  router.get('/me', requireAuth, (req: AuthedRequest, res) => {
    return res.status(200).json({
      user: toPublicUser(req.authUser!),
    });
  });

  router.post('/logout', requireAuth, (req: AuthedRequest, res) => {
    if (req.authJti && req.authExp) {
      revokeSessionToken(req.authJti, req.authExp);
    }
    return res.status(200).json({ ok: true });
  });

  return router;
}

export function createUserDataRouter() {
  const router = express.Router();
  router.use(requireAuth);

  router.get('/profile', (req: AuthedRequest, res) => {
    return res.status(200).json({ profile: toPublicUser(req.authUser!) });
  });

  router.patch('/language', (req: AuthedRequest, res) => {
    const parsed = z.object({ language: languageSchema }).safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, 400, 'INVALID_LANGUAGE', 'Unsupported language.');
    }
    req.authUser!.preferredLanguage = parsed.data.language;
    req.authUser!.updatedAt = new Date().toISOString();
    saveStore();
    return res.status(200).json({ preferredLanguage: req.authUser!.preferredLanguage });
  });

  router.get('/analyses', (req: AuthedRequest, res) => {
    const store = getStore();
    const items = store.analyses
      .filter((a) => a.ownerId === req.authUser!.id)
      .sort((a, b) => b.createdAtMs - a.createdAtMs)
      .slice(0, 50);
    return res.status(200).json({ analyses: items });
  });

  router.post('/analyses', (req: AuthedRequest, res) => {
    const parsed = analysisSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, 400, 'INVALID_INPUT', 'Could not save analysis.');
    }
    const store = getStore();
    const record = {
      id: `an_${crypto.randomBytes(10).toString('hex')}`,
      ownerId: req.authUser!.id,
      ...parsed.data,
      createdAtMs: Date.now(),
    };
    store.analyses.push(record);
    saveStore();
    return res.status(201).json({ analysis: record });
  });

  router.delete('/analyses/:id', (req: AuthedRequest, res) => {
    const store = getStore();
    const id = req.params.id;
    const idx = store.analyses.findIndex((a) => a.id === id && a.ownerId === req.authUser!.id);
    if (idx === -1) {
      return sendError(res, 404, 'NOT_FOUND', 'Analysis not found.');
    }
    store.analyses.splice(idx, 1);
    saveStore();
    return res.status(200).json({ ok: true });
  });

  router.get('/bookmarks', (req: AuthedRequest, res) => {
    const store = getStore();
    const bookmarks = store.bookmarks.filter((b) => b.ownerId === req.authUser!.id);
    return res.status(200).json({ bookmarks });
  });

  router.put('/bookmarks/:patternId', (req: AuthedRequest, res) => {
    const patternId = req.params.patternId;
    if (!/^[a-z0-9-]{1,64}$/.test(patternId)) {
      return sendError(res, 400, 'INVALID_PATTERN_ID', 'Invalid pattern ID.');
    }
    const parsed = bookmarkSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, 400, 'INVALID_INPUT', 'Invalid bookmark data.');
    }
    const store = getStore();
    const existing = store.bookmarks.find(
      (b) => b.ownerId === req.authUser!.id && b.patternId === patternId
    );
    if (!existing) {
      store.bookmarks.push({
        ownerId: req.authUser!.id,
        patternId,
        patternName: parsed.data.patternName,
        category: parsed.data.category,
        createdAtMs: Date.now(),
      });
      saveStore();
    }
    return res.status(200).json({ ok: true });
  });

  router.delete('/bookmarks/:patternId', (req: AuthedRequest, res) => {
    const patternId = req.params.patternId;
    const store = getStore();
    const idx = store.bookmarks.findIndex(
      (b) => b.ownerId === req.authUser!.id && b.patternId === patternId
    );
    if (idx !== -1) {
      store.bookmarks.splice(idx, 1);
      saveStore();
    }
    return res.status(200).json({ ok: true });
  });

  return router;
}

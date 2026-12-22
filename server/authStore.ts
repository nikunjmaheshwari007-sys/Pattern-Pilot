import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export interface StoredUser {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  preferredLanguage: 'Python' | 'Java' | 'JavaScript' | 'C++';
  createdAt: string;
  updatedAt: string;
}

export interface StoredAnalysis {
  id: string;
  ownerId: string;
  kind: 'identify' | 'recommend' | 'antipatterns' | 'refactor';
  title: string;
  language: 'Python' | 'Java' | 'JavaScript' | 'C++';
  inputText: string;
  resultSummary: string;
  resultPattern?: string;
  resultCategory?: string;
  confidence?: number;
  why?: string;
  beginnerTip?: string;
  outputCode?: string;
  mermaid?: string;
  keyClues?: string[];
  recommendations?: Array<{
    pattern: string;
    category: string;
    fitScore: number;
    whyItFits: string;
    whenNotToUse: string;
    exampleCode: string;
  }>;
  issues?: Array<{
    name: string;
    severity: 'low' | 'medium' | 'high';
    explanation: string;
    fixHint: string;
  }>;
  createdAtMs: number;
}

export interface StoredBookmark {
  ownerId: string;
  patternId: string;
  patternName: string;
  category: 'Creational' | 'Structural' | 'Behavioral';
  createdAtMs: number;
}

interface StoreShape {
  users: StoredUser[];
  revokedJtis: Record<string, number>;
  analyses: StoredAnalysis[];
  bookmarks: StoredBookmark[];
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DATA_FILE = path.join(DATA_DIR, 'app-store.json');

const SESSION_SECRET =
  process.env.AUTH_SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function emptyStore(): StoreShape {
  return {
    users: [],
    revokedJtis: {},
    analyses: [],
    bookmarks: [],
  };
}

let memoryStore: StoreShape | null = null;
let diskWritable = true;

function loadStore(): StoreShape {
  if (memoryStore) return memoryStore;
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<StoreShape>;
      memoryStore = {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        revokedJtis:
          parsed.revokedJtis && typeof parsed.revokedJtis === 'object'
            ? parsed.revokedJtis
            : {},
        analyses: Array.isArray(parsed.analyses) ? parsed.analyses : [],
        bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      };
      return memoryStore;
    }
  } catch {
    diskWritable = false;
  }
  memoryStore = emptyStore();
  return memoryStore;
}

function pruneStore(store: StoreShape): void {
  const now = Date.now();
  for (const [jti, exp] of Object.entries(store.revokedJtis)) {
    if (exp < now) delete store.revokedJtis[jti];
  }
}

export function saveStore(): void {
  const store = loadStore();
  pruneStore(store);
  if (!diskWritable) return;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
    }
    const tmp = `${DATA_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(store), { encoding: 'utf8', mode: 0o600 });
    fs.renameSync(tmp, DATA_FILE);
  } catch {
    diskWritable = false;
  }
}

export function getStore(): StoreShape {
  return loadStore();
}

export function normalizeEmail(raw: string): string | null {
  const email = raw.trim().toLowerCase();
  if (email.length < 3 || email.length > 254) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return null;
  return email;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const keyBuf = Buffer.from(keyHex, 'hex');
    const derived = crypto.scryptSync(password, salt, 64);
    if (keyBuf.length !== derived.length) return false;
    return crypto.timingSafeEqual(keyBuf, derived);
  } catch {
    return false;
  }
}

function safeEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

interface SessionPayload {
  sub: string;
  email: string;
  jti: string;
  iat: number;
  exp: number;
}

export function issueSessionToken(user: StoredUser): string {
  const now = Date.now();
  const payload: SessionPayload = {
    sub: user.id,
    email: user.email,
    jti: crypto.randomUUID(),
    iat: now,
    exp: now + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(
  token: string
): { user: StoredUser; jti: string; exp: number } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expected = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  if (!safeEquals(sig, expected)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed || typeof parsed.exp !== 'number' || Date.now() > parsed.exp) return null;
    if (!parsed.sub || !parsed.email || !parsed.jti) return null;
    const store = getStore();
    if (store.revokedJtis[parsed.jti]) return null;
    const user = store.users.find((u) => u.id === parsed.sub);
    if (!user) return null;
    return { user, jti: parsed.jti, exp: parsed.exp };
  } catch {
    return null;
  }
}

export function revokeSessionToken(jti: string, exp: number): void {
  const store = getStore();
  store.revokedJtis[jti] = exp;
  saveStore();
}

export function toPublicUser(user: StoredUser) {
  return {
    uid: user.id,
    displayName: user.name,
    email: user.email,
    phoneNumber: null,
    photoURL: null,
    preferredLanguage: user.preferredLanguage,
    provider: 'email' as const,
  };
}

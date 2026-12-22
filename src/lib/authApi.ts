import type { SupportedLanguage } from '../../shared/patterns';

export interface EmailAuthUser {
  uid: string;
  displayName: string;
  email: string;
  phoneNumber: null;
  photoURL: null;
  preferredLanguage: SupportedLanguage;
  provider: 'email';
}

export interface AuthSessionResponse {
  token: string;
  user: EmailAuthUser;
}

export interface ApiErrorPayload {
  error?: {
    code?: string;
    message?: string;
  };
}

// Held strictly in JS memory (never written to localStorage or sessionStorage)
let inMemoryToken: string | null = null;

export function setPhoneAuthToken(token: string | null): void {
  inMemoryToken = token;
}

export function getPhoneAuthToken(): string | null {
  return inMemoryToken;
}

async function apiRequest<T>(
  url: string,
  options: RequestInit = {},
  includeAuth = false
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (includeAuth && inMemoryToken) {
    headers.Authorization = `Bearer ${inMemoryToken}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const data = (await response.json().catch(() => ({}))) as T & ApiErrorPayload;
  if (!response.ok) {
    const err = new Error(data.error?.message || 'Request failed. Please try again.') as Error & {
      code?: string;
      status?: number;
    };
    err.code = data.error?.code;
    err.status = response.status;
    throw err;
  }
  return data;
}

export async function apiRegisterEmail(payload: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthSessionResponse> {
  return apiRequest<AuthSessionResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiLoginEmailPassword(payload: {
  email: string;
  password: string;
}): Promise<AuthSessionResponse> {
  return apiRequest<AuthSessionResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiLogoutEmail(): Promise<void> {
  if (!inMemoryToken) return;
  try {
    await apiRequest('/api/auth/logout', { method: 'POST' }, true);
  } catch {
    // Clear local session regardless of network outcome
  }
}

export async function apiUpdatePhoneLanguage(language: SupportedLanguage): Promise<void> {
  await apiRequest(
    '/api/user/language',
    {
      method: 'PATCH',
      body: JSON.stringify({ language }),
    },
    true
  );
}

export async function apiListAnalyses() {
  return apiRequest<{ analyses: Record<string, unknown>[] }>(
    '/api/user/analyses',
    { method: 'GET' },
    true
  );
}

export async function apiSaveAnalysis(payload: Record<string, unknown>) {
  return apiRequest<{ analysis: Record<string, unknown> }>(
    '/api/user/analyses',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    true
  );
}

export async function apiDeleteAnalysis(id: string) {
  return apiRequest<{ ok: true }>(
    `/api/user/analyses/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    true
  );
}

export async function apiListBookmarks() {
  return apiRequest<{ bookmarks: Record<string, unknown>[] }>(
    '/api/user/bookmarks',
    { method: 'GET' },
    true
  );
}

export async function apiSetBookmark(
  patternId: string,
  payload: { patternName: string; category: 'Creational' | 'Structural' | 'Behavioral' },
  bookmarked: boolean
) {
  if (bookmarked) {
    return apiRequest<{ ok: true }>(
      `/api/user/bookmarks/${encodeURIComponent(patternId)}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
      true
    );
  }
  return apiRequest<{ ok: true }>(
    `/api/user/bookmarks/${encodeURIComponent(patternId)}`,
    { method: 'DELETE' },
    true
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Copy, Eye, EyeOff, KeyRound, Play, RotateCcw } from 'lucide-react';
import { CustomSelect, type CustomSelectOption } from './CustomSelect';
import { CodeBlock } from './CodeBlock';
import { PREMIUM_EASE } from './MotionPrimitives';
import { useToast } from '../context/ToastContext';

export interface PlaygroundEndpoint {
  id: string;
  method: 'GET' | 'POST';
  path: string;
  title: string;
  authRequired: boolean;
  bodyExample?: string;
}

interface ApiPlaygroundProps {
  endpoints: PlaygroundEndpoint[];
}

function statusMeta(status: number): { label: string; className: string } {
  if (status >= 200 && status < 300) {
    return {
      label: 'Success',
      className:
        'border-[#b9c2aa] bg-[#f3f5ee] text-[#3d4a2d] dark:border-[#9eb086]/35 dark:bg-[#9eb086]/10 dark:text-[#c9d6b6]',
    };
  }
  if (status === 401) {
    return {
      label: 'Missing key',
      className:
        'border-[#d6be86] bg-[#faf5e8] text-[#73551c] dark:border-[#e4cfa0]/35 dark:bg-[#e4cfa0]/10 dark:text-[#ebd8ad]',
    };
  }
  if (status === 403) {
    return {
      label: 'Forbidden',
      className:
        'border-[#d4b0aa] bg-[#f9f0ee] text-[#7a3832] dark:border-[#d4968f]/35 dark:bg-[#d4968f]/10 dark:text-[#e3b5ae]',
    };
  }
  if (status === 422 || status === 400) {
    return {
      label: 'Rejected input',
      className:
        'border-[#cfc9be] bg-[#f4f2ee] text-[#49433a] dark:border-[#c8c0b2]/30 dark:bg-[#c8c0b2]/10 dark:text-[#ded8cd]',
    };
  }
  return {
    label: 'Error',
    className:
      'border-[#d4b0aa] bg-[#f9f0ee] text-[#7a3832] dark:border-[#d4968f]/35 dark:bg-[#d4968f]/10 dark:text-[#e3b5ae]',
  };
}

export function ApiPlayground({ endpoints }: ApiPlaygroundProps) {
  const { showToast } = useToast();
  const defaultEp = endpoints.find((e) => e.id === 'identify') || endpoints[0];
  const [selectedId, setSelectedId] = useState(defaultEp.id);
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [bodyText, setBodyText] = useState(defaultEp.bodyExample || '');
  const [sending, setSending] = useState(false);
  const [clientError, setClientError] = useState<string | null>(null);
  const [copiedCurl, setCopiedCurl] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const [result, setResult] = useState<{
    status: number;
    statusText: string;
    durationMs: number;
    body: string;
    endpointPath: string;
  } | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const active = endpoints.find((e) => e.id === selectedId) || endpoints[0];

  const options: CustomSelectOption<string>[] = useMemo(
    () =>
      endpoints.map((ep) => ({
        value: ep.id,
        label: `${ep.method} ${ep.path}`,
        description: ep.authRequired ? 'API key required' : 'Public endpoint',
      })),
    [endpoints]
  );

  const handleSelectEndpoint = (nextId: string) => {
    const next = endpoints.find((e) => e.id === nextId);
    if (!next) return;
    setSelectedId(nextId);
    setBodyText(next.bodyExample || '');
    setClientError(null);
    setResult(null);
  };

  const runRequest = async (ep: PlaygroundEndpoint, keyOverride?: string, bodyOverride?: string) => {
    setClientError(null);

    const nextBody = bodyOverride !== undefined ? bodyOverride : bodyText;
    const nextKey = keyOverride !== undefined ? keyOverride : apiKey;

    let parsedBody: string | undefined;
    if (ep.method === 'POST') {
      try {
        JSON.parse(nextBody);
        parsedBody = nextBody;
      } catch {
        setClientError('Request body must be valid JSON before sending.');
        return;
      }
    }

    const headers: Record<string, string> = {};
    if (ep.method === 'POST') headers['Content-Type'] = 'application/json';
    if (nextKey.trim()) headers['x-api-key'] = nextKey.trim();

    setSending(true);
    const started = performance.now();
    try {
      const res = await fetch(ep.path, {
        method: ep.method,
        headers,
        body: ep.method === 'POST' ? parsedBody : undefined,
      });
      const durationMs = Math.round(performance.now() - started);
      const raw = await res.text();
      let formatted = raw;
      try {
        formatted = JSON.stringify(JSON.parse(raw), null, 2);
      } catch {
        // Keep raw text if server returned non-JSON
      }
      setResult({
        status: res.status,
        statusText: res.statusText || '',
        durationMs,
        body: formatted,
        endpointPath: ep.path,
      });
    } catch {
      setClientError('Network error while calling this endpoint. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const handleCopyCurl = async () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const lines = [`curl -X ${active.method} "${origin}${active.path}"`];
    if (active.authRequired) {
      lines.push(`  -H "x-api-key: YOUR_API_KEY"`);
    }
    if (active.method === 'POST') {
      lines.push(`  -H "Content-Type: application/json"`);
      const singleLine = bodyText.replace(/\n\s*/g, ' ').replace(/'/g, "'\\''");
      lines.push(`  -d '${singleLine}'`);
    }
    try {
      await navigator.clipboard.writeText(lines.join(' \\\n'));
      setCopiedCurl(true);
      showToast('Copied cURL snippet (with YOUR_API_KEY placeholder).');
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => {
        copyTimerRef.current = null;
        setCopiedCurl(false);
      }, 1800);
    } catch {
      showToast('Could not copy cURL command.', 'error');
    }
  };

  const runQuickPreset = (preset: 'health' | '401' | '403') => {
    if (preset === 'health') {
      const ep = endpoints.find((e) => e.id === 'health') || active;
      setSelectedId(ep.id);
      setBodyText(ep.bodyExample || '');
      void runRequest(ep, '', '');
      return;
    }
    const identifyEp = endpoints.find((e) => e.id === 'identify') || active;
    setSelectedId(identifyEp.id);
    const nextBody = identifyEp.bodyExample || bodyText;
    setBodyText(nextBody);
    if (preset === '401') {
      setApiKey('');
      void runRequest(identifyEp, '', nextBody);
    } else {
      setApiKey('invalid-demo-key');
      void runRequest(identifyEp, 'invalid-demo-key', nextBody);
    }
  };

  const badge = result ? statusMeta(result.status) : null;

  return (
    <section
      id="playground"
      className="scroll-mt-24 overflow-hidden rounded-2xl border border-black/[0.09] bg-[var(--surface-elevated)] shadow-[0_18px_48px_-32px_rgba(9, 9, 11,0.2)] dark:border-white/[0.12] dark:shadow-[0_24px_64px_-32px_rgba(255, 255, 255,0.28)]"
    >
      {/* Header Band */}
      <div className="border-b hairline-rule bg-[var(--surface-subtle)]/70 px-6 py-5 sm:px-7 dark:bg-[#0c0c0f]/90">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-wide text-[#18181b] dark:text-[#e4e4e7]">
              Interactive runner
            </p>
            <h2 className="mt-1 font-display text-xl font-bold tracking-tight text-neutral-950 dark:text-white">
              Live API Playground
            </h2>
            <p className="mt-1 text-sm text-neutral-600 dark:text-[#d4d4d8]">
              Send real requests to{' '}
              <code className="rounded bg-[#18181b]/10 px-1.5 py-0.5 font-mono text-xs text-[#18181b] dark:bg-white/10 dark:text-[#e4e4e7]">
                /api/v1/*
              </code>{' '}
              right from this page. Keys stay in memory only.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={sending}
              onClick={() => runQuickPreset('health')}
              className="inline-flex items-center rounded-lg border border-[#b9c2aa]/80 bg-[#f3f5ee]/80 px-2.5 py-1.5 text-xs font-medium text-[#3d4a2d] transition-colors hover:border-[#8c9c74] hover:bg-[#e8ede0] disabled:opacity-50 cursor-pointer whitespace-nowrap dark:border-[#9eb086]/28 dark:bg-[#9eb086]/10 dark:text-[#c9d6b6] dark:hover:border-[#9eb086]/55 dark:hover:bg-[#9eb086]/18"
            >
              Try 200 health
            </button>
            <button
              type="button"
              disabled={sending}
              onClick={() => runQuickPreset('401')}
              className="inline-flex items-center rounded-lg border border-[#d6be86]/80 bg-[#faf5e8]/80 px-2.5 py-1.5 text-xs font-medium text-[#73551c] transition-colors hover:border-[#b89352] hover:bg-[#f2e8cd] disabled:opacity-50 cursor-pointer whitespace-nowrap dark:border-[#e4cfa0]/28 dark:bg-[#e4cfa0]/10 dark:text-[#ebd8ad] dark:hover:border-[#e4cfa0]/55 dark:hover:bg-[#e4cfa0]/18"
            >
              Try 401
            </button>
            <button
              type="button"
              disabled={sending}
              onClick={() => runQuickPreset('403')}
              className="inline-flex items-center rounded-lg border border-[#d4b0aa]/80 bg-[#f9f0ee]/80 px-2.5 py-1.5 text-xs font-medium text-[#7a3832] transition-colors hover:border-[#b57a73] hover:bg-[#f2e0dd] disabled:opacity-50 cursor-pointer whitespace-nowrap dark:border-[#d4968f]/28 dark:bg-[#d4968f]/10 dark:text-[#e3b5ae] dark:hover:border-[#d4968f]/55 dark:hover:bg-[#d4968f]/18"
            >
              Try 403
            </button>
          </div>
        </div>
      </div>

      {/* Body Controls */}
      <div className="p-6 sm:p-7">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label
              htmlFor="playground-endpoint"
              className="mb-1.5 block text-xs font-semibold text-neutral-700 dark:text-[#e4e4e7]"
            >
              Endpoint
            </label>
            <CustomSelect
              id="playground-endpoint"
              value={selectedId}
              onChange={handleSelectEndpoint}
              options={options}
              ariaLabel="Choose API endpoint"
              className="w-full"
              menuClassName="w-full min-w-[260px]"
            />
          </div>

          <div>
            <label
              htmlFor="playground-api-key"
              className="mb-1.5 block text-xs font-semibold text-neutral-700 dark:text-[#e4e4e7]"
            >
              x-api-key header{' '}
              <span className="font-normal text-neutral-500 dark:text-[#a1a1aa]">
                {active.authRequired ? '(required for 200)' : '(optional)'}
              </span>
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              <input
                id="playground-api-key"
                type={showKey ? 'text' : 'password'}
                autoComplete="off"
                spellCheck={false}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="Paste a valid API key (never stored)"
                className="ev-input-surface h-10 w-full rounded-xl pl-9 pr-10 font-mono text-xs"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                aria-label={showKey ? 'Hide API key' : 'Show API key'}
                className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-neutral-400 transition-colors hover:text-neutral-700 cursor-pointer dark:hover:text-neutral-200"
              >
                {showKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {active.method === 'POST' && (
            <motion.div
              key="body-editor"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: PREMIUM_EASE }}
              className="mt-5"
            >
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="playground-body"
                  className="text-xs font-semibold text-neutral-700 dark:text-[#e4e4e7]"
                >
                  JSON request body
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setBodyText(active.bodyExample || '');
                    setClientError(null);
                  }}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-neutral-600 transition-colors hover:bg-[var(--surface-subtle)] hover:text-neutral-950 cursor-pointer dark:text-[#a1a1aa] dark:hover:text-white"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset example</span>
                </button>
              </div>
              <textarea
                id="playground-body"
                rows={7}
                spellCheck={false}
                value={bodyText}
                onChange={(e) => {
                  setBodyText(e.target.value);
                  if (clientError) setClientError(null);
                }}
                className="ev-input-surface w-full resize-none rounded-xl border-[#e6e1d7] bg-[#faf9f6] p-3.5 font-mono text-[12.5px] leading-relaxed text-[#1c1a17] dark:border-white/[0.1] dark:bg-[#0b0a09] dark:text-[#ebe7df]"
              />
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => void handleCopyCurl()}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 transition-colors hover:text-[var(--accent)] cursor-pointer dark:text-neutral-400 dark:hover:text-[var(--accent)]"
          >
            {copiedCurl ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#7d5f24] dark:text-[#e4cfa0]" />
                <span>Copied cURL</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy as cURL</span>
              </>
            )}
          </button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            disabled={sending}
            onClick={() => void runRequest(active)}
            className="ev-btn-primary inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#09090b] dark:focus-visible:ring-white"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>{sending ? 'Sending...' : 'Send request'}</span>
          </motion.button>
        </div>

        <AnimatePresence initial={false}>
          {clientError && (
            <motion.div
              key="client-error"
              role="alert"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: PREMIUM_EASE }}
              className="mt-4 rounded-xl border border-[#d4b0aa] bg-[#f9f0ee] px-4 py-3 text-xs font-medium text-[#7a3832] dark:border-[#d4968f]/35 dark:bg-[#d4968f]/10 dark:text-[#e3b5ae]"
            >
              {clientError}
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait" initial={false}>
          {result && badge && (
            <motion.div
              key={`${result.endpointPath}-${result.status}-${result.durationMs}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: PREMIUM_EASE }}
              className="mt-6 space-y-3 border-t hairline-rule pt-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono font-semibold tabular-nums ${badge.className}`}
                  >
                    <span>HTTP {result.status}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-sans font-medium">{badge.label}</span>
                  </span>
                  <span className="font-mono text-neutral-500 dark:text-neutral-400">
                    {result.endpointPath}
                  </span>
                </div>
                <span className="font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
                  {result.durationMs} ms
                </span>
              </div>
              <CodeBlock
                label="Live response body"
                language="json"
                code={result.body}
                maxHeightClass="max-h-[340px]"
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}

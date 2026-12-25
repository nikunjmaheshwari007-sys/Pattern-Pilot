import { useEffect, useRef, useState } from 'react';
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
        'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300',
    };
  }
  if (status === 401) {
    return {
      label: 'Missing key',
      className:
        'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-300',
    };
  }
  if (status === 403) {
    return {
      label: 'Forbidden',
      className:
        'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-300',
    };
  }
  if (status === 422 || status === 400) {
    return {
      label: 'Rejected input',
      className:
        'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-300',
    };
  }
  return {
    label: 'Error',
    className:
      'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300',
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

  const options: CustomSelectOption<string>[] = endpoints.map((ep) => ({
    value: ep.id,
    label: `${ep.method} ${ep.path}`,
    description: ep.authRequired ? 'API key required' : 'Public endpoint',
  }));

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
      className="scroll-mt-24 overflow-hidden rounded-2xl border hairline-rule bg-[var(--surface-elevated)]"
    >
      {/* Header Band */}
      <div className="relative overflow-hidden border-b hairline-rule bg-[var(--surface-subtle)]/55 px-6 py-5 sm:px-7">
        <div
          aria-hidden="true"
          className="bg-drafting-grid pointer-events-none absolute inset-0 opacity-35 [mask-image:linear-gradient(to_left,black_10%,transparent_75%)]"
        />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-violet-700 dark:text-violet-300">
              Interactive runner
            </p>
            <h2 className="mt-1 font-display text-xl font-bold tracking-tight text-slate-950 dark:text-white">
              Live API Playground
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Send real requests to <code className="font-mono text-xs">/api/v1/*</code> right from this page. Keys stay in memory only.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={sending}
              onClick={() => runQuickPreset('health')}
              className="rounded-lg border hairline-rule bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:text-slate-950 disabled:opacity-50 cursor-pointer whitespace-nowrap dark:text-slate-300 dark:hover:border-white/20 dark:hover:text-white"
            >
              Try 200 health
            </button>
            <button
              type="button"
              disabled={sending}
              onClick={() => runQuickPreset('401')}
              className="rounded-lg border hairline-rule bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:text-slate-950 disabled:opacity-50 cursor-pointer whitespace-nowrap dark:text-slate-300 dark:hover:border-white/20 dark:hover:text-white"
            >
              Try 401
            </button>
            <button
              type="button"
              disabled={sending}
              onClick={() => runQuickPreset('403')}
              className="rounded-lg border hairline-rule bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:text-slate-950 disabled:opacity-50 cursor-pointer whitespace-nowrap dark:text-slate-300 dark:hover:border-white/20 dark:hover:text-white"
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
              className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400"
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
              className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400"
            >
              x-api-key header {active.authRequired ? '(required for 200)' : '(optional)'}
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="playground-api-key"
                type={showKey ? 'text' : 'password'}
                autoComplete="off"
                spellCheck={false}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="Paste a valid API key (never stored)"
                className="h-10 w-full rounded-xl border hairline-rule bg-[var(--surface-canvas)] pl-9 pr-10 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                aria-label={showKey ? 'Hide API key' : 'Show API key'}
                className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 transition-colors hover:text-slate-700 cursor-pointer dark:hover:text-slate-200"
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
                  className="text-xs font-semibold text-slate-600 dark:text-slate-400"
                >
                  JSON request body
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setBodyText(active.bodyExample || '');
                    setClientError(null);
                  }}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-500 transition-colors hover:bg-[var(--surface-subtle)] hover:text-slate-900 cursor-pointer dark:text-slate-400 dark:hover:text-white"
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
                className="w-full rounded-xl border hairline-rule bg-[var(--surface-canvas)] p-3.5 font-mono text-xs leading-relaxed text-slate-900 transition-colors focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20 dark:text-slate-100"
              />
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => void handleCopyCurl()}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-slate-900 cursor-pointer dark:text-slate-400 dark:hover:text-white"
          >
            {copiedCurl ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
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
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-95 disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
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
              className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200"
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
                  <span className="font-mono text-slate-500 dark:text-slate-400">
                    {result.endpointPath}
                  </span>
                </div>
                <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {result.durationMs} ms
                </span>
              </div>
              <CodeBlock label="Live response body" code={result.body} maxHeightClass="max-h-[340px]" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}

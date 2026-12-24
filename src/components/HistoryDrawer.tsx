import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Clock, Code2, Lightbulb, Sparkles, Trash2, Wrench, X, LogIn } from 'lucide-react';
import type { AnalysisKind, AnalysisRecord } from '../lib/userData';
import { CategoryLabel } from './CategoryLabel';
import { PREMIUM_EASE } from './MotionPrimitives';

interface HistoryDrawerProps {
  open: boolean;
  onClose: () => void;
  signedIn: boolean;
  authBusy: boolean;
  onSignIn: () => void;
  items: AnalysisRecord[];
  loading: boolean;
  onSelect: (record: AnalysisRecord) => void;
  onDelete: (id: string) => void;
  deletingId: string | null;
}

const KIND_META: Record<
  AnalysisKind,
  { label: string; icon: typeof Code2 }
> = {
  identify: { label: 'Identify', icon: Code2 },
  recommend: { label: 'Recommend', icon: Lightbulb },
  antipatterns: { label: 'Anti-patterns', icon: Sparkles },
  refactor: { label: 'Refactor', icon: Wrench },
};

function formatDate(record: AnalysisRecord): string {
  const ts = record.createdAt;
  if (!ts || typeof ts.toDate !== 'function') return 'Just now';
  try {
    return ts.toDate().toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return 'Recently';
  }
}

export function HistoryDrawer({
  open,
  onClose,
  signedIn,
  authBusy,
  onSignIn,
  items,
  loading,
  onSelect,
  onDelete,
  deletingId,
}: HistoryDrawerProps) {
  const [filterKind, setFilterKind] = useState<'all' | AnalysisKind>('all');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    const prevPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = prevPaddingRight;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  const filtered = useMemo(() => {
    if (filterKind === 'all') return items;
    return items.filter((item) => item.kind === filterKind);
  }, [items, filterKind]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex h-dvh w-full justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/45 backdrop-blur-xs"
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="history-drawer-title"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.32, ease: PREMIUM_EASE }}
            className="relative z-10 h-full w-full max-w-lg overflow-y-auto overscroll-contain border-l hairline-rule bg-[var(--surface-elevated)] shadow-2xl"
          >
            <div className="min-h-full p-6 sm:p-7">
              <div className="flex items-start justify-between gap-4 border-b hairline-rule pb-5">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-700 dark:text-violet-300">
                    <Clock className="h-3.5 w-3.5" />
                    <span>Personal workspace</span>
                  </div>
                  <h2
                    id="history-drawer-title"
                    className="mt-1 font-display text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white"
                  >
                    Your saved history
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close history"
                  className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {!signedIn ? (
                <div className="mt-10 rounded-2xl border hairline-rule bg-[var(--surface-subtle)] p-6 text-center">
                  <p className="font-display text-base font-bold text-slate-950 dark:text-white">
                    Sign in to keep your analyses private
                  </p>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                    Every user gets their own separate history, language preference, and saved patterns.
                  </p>
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={onSignIn}
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-60"
                  >
                    <LogIn className="h-4 w-4" />
                    <span>Sign in</span>
                  </button>
                </div>
              ) : (
                <>
                  <div className="mt-5 flex flex-wrap gap-1.5">
                    {(['all', 'identify', 'recommend', 'antipatterns', 'refactor'] as const).map(
                      (k) => {
                        const active = filterKind === k;
                        return (
                          <button
                            key={k}
                            type="button"
                            onClick={() => setFilterKind(k)}
                            className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                              active
                                ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                                : 'bg-[var(--surface-subtle)] text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white'
                            }`}
                          >
                            {k === 'all' ? `All (${items.length})` : KIND_META[k].label}
                          </button>
                        );
                      }
                    )}
                  </div>

                  {loading ? (
                    <div className="mt-10 space-y-3">
                      {[1, 2, 3].map((n) => (
                        <div
                          key={n}
                          className="h-24 animate-pulse rounded-xl bg-[var(--surface-subtle)]"
                        />
                      ))}
                    </div>
                  ) : filtered.length === 0 ? (
                    <div className="mt-10 rounded-2xl border border-dashed hairline-rule px-6 py-12 text-center">
                      <div
                        aria-hidden="true"
                        className="mx-auto mb-3.5 flex h-11 w-11 items-center justify-center rounded-xl border hairline-rule bg-[var(--surface-subtle)] text-slate-400"
                      >
                        <Clock className="h-5 w-5" />
                      </div>
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                        {items.length > 0 && filterKind !== 'all'
                          ? `No ${KIND_META[filterKind].label} analyses yet`
                          : 'No saved analyses yet'}
                      </p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {items.length > 0 && filterKind !== 'all'
                          ? 'Try switching back to All to see your other saved runs.'
                          : 'Run any check on this page and it will appear here automatically.'}
                      </p>
                      {items.length > 0 && filterKind !== 'all' && (
                        <button
                          type="button"
                          onClick={() => setFilterKind('all')}
                          className="mt-4 inline-flex items-center rounded-lg border hairline-rule bg-[var(--surface-subtle)] px-3 py-1.5 text-xs font-semibold text-violet-700 transition-colors hover:border-violet-300 dark:text-violet-300 dark:hover:border-violet-700"
                        >
                          Show all ({items.length})
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="mt-5 divide-y hairline-rule rounded-xl border hairline-rule overflow-hidden">
                      {filtered.map((item) => {
                        const meta = KIND_META[item.kind] || KIND_META.identify;
                        const Icon = meta.icon;
                        return (
                          <div
                            key={item.id}
                            className="group bg-[var(--surface-elevated)] p-4 transition-colors hover:bg-slate-50 dark:hover:bg-[#171a24]"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <button
                                type="button"
                                onClick={() => {
                                  onSelect(item);
                                  onClose();
                                }}
                                className="min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded-md"
                              >
                                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                                  <span className="inline-flex items-center gap-1 font-semibold text-violet-700 dark:text-violet-300">
                                    <Icon className="h-3 w-3" />
                                    {meta.label}
                                  </span>
                                  <span>· {item.language}</span>
                                  <span>· {formatDate(item)}</span>
                                </div>
                                <p className="mt-1 truncate font-display text-sm font-bold text-slate-950 group-hover:text-violet-700 dark:text-white dark:group-hover:text-violet-300">
                                  {item.title}
                                </p>
                                {item.resultCategory && (
                                  <div className="mt-1.5">
                                    <CategoryLabel category={item.resultCategory} />
                                  </div>
                                )}
                                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                                  {item.resultSummary}
                                </p>
                              </button>

                              <button
                                type="button"
                                disabled={deletingId === item.id}
                                onClick={() => onDelete(item.id)}
                                aria-label={`Delete ${item.title}`}
                                className="shrink-0 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}

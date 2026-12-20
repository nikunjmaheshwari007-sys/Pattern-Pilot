import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, X, CheckCircle2 } from 'lucide-react';
import {
  DESIGN_PATTERNS,
  type DesignPattern,
  type PatternCategory,
} from '../../shared/patterns';
import { CategoryLabel } from '../components/CategoryLabel';
import { CodeBlock } from '../components/CodeBlock';

const CATEGORY_ORDER: PatternCategory[] = ['Creational', 'Structural', 'Behavioral'];

export function PatternsPage() {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'All' | PatternCategory>(() => {
    if (typeof window === 'undefined') return 'All';
    const param = new URLSearchParams(window.location.search).get('category');
    if (param === 'Creational' || param === 'Structural' || param === 'Behavioral') {
      return param;
    }
    return 'All';
  });
  const [selected, setSelected] = useState<DesignPattern | null>(null);

  useEffect(() => {
    if (!selected) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelected(null);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [selected]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DESIGN_PATTERNS.filter((p) => {
      const matchesCat = filter === 'All' || p.category === filter;
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.oneLiner.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.analogy.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [query, filter]);

  const grouped = useMemo(() => {
    return CATEGORY_ORDER.map((cat) => ({
      category: cat,
      items: filtered.filter((p) => p.category === cat),
    })).filter((g) => g.items.length > 0);
  }, [filtered]);

  return (
    <div className="mx-auto max-w-6xl px-5 py-12 sm:px-6">
      <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
        Design patterns
      </h1>

      {/* Search & Category Filter */}
      <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search patterns or analogies..."
            aria-label="Search design patterns"
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
          {(['All', ...CATEGORY_ORDER] as const).map((cat) => {
            const active = filter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Grouped Pattern Grid */}
      <div className="mt-10 space-y-12">
        {grouped.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center dark:border-slate-800 dark:bg-slate-900">
            <p className="text-base font-semibold text-slate-900 dark:text-white">
              No patterns matched “{query}”
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setFilter('All');
              }}
              className="mt-3 text-sm font-semibold text-violet-600 hover:underline dark:text-violet-400"
            >
              Clear search and show all 23
            </button>
          </div>
        ) : (
          grouped.map(({ category, items }) => (
            <section key={category}>
              <div className="mb-4 flex items-center gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
                <CategoryLabel category={category} />
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  · {items.length}
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((pattern, idx) => (
                  <motion.button
                    key={pattern.id}
                    type="button"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, delay: Math.min(idx * 0.03, 0.24) }}
                    whileHover={{ y: -2 }}
                    onClick={() => setSelected(pattern)}
                    className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 text-left transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      {pattern.name}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      {pattern.oneLiner}
                    </p>
                  </motion.button>
                ))}
              </div>
            </section>
          ))
        )}
      </div>

      {/* Pattern Detail Modal */}
      <AnimatePresence>
        {selected && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelected(null)}
              className="absolute inset-0 bg-slate-950/50 backdrop-blur-xs"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="pattern-modal-title"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-7 dark:border-slate-700 dark:bg-slate-900"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <CategoryLabel category={selected.category} />
                  <h2
                    id="pattern-modal-title"
                    className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white"
                  >
                    {selected.name}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label="Close pattern details"
                  className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {selected.summary}
              </p>

              <div className="mt-5 rounded-xl bg-gradient-to-br from-violet-50 to-blue-50 p-4 dark:from-violet-950/40 dark:to-blue-950/40">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-violet-700 dark:text-violet-300">
                  Everyday analogy
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                  {selected.analogy}
                </p>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    When to use it
                  </h3>
                  <ul className="mt-2 space-y-1.5">
                    {selected.whenToUse.map((tip, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2 text-sm text-slate-700 dark:text-slate-300"
                      >
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    When to skip it
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    {selected.whenNotToUse}
                  </p>
                </div>
              </div>

              <div className="mt-5">
                <CodeBlock
                  label={`Simple ${selected.exampleLanguage} example`}
                  code={selected.exampleCode}
                />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

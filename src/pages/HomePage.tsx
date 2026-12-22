import { useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { CATEGORY_META, type PatternCategory } from '../../shared/patterns';
import { MaskedWord, PREMIUM_EASE, Reveal } from '../components/MotionPrimitives';

interface HomePageProps {
  onNavigate: (path: string) => void;
}

const CATEGORIES: {
  key: PatternCategory;
  count: string;
  numericCount: number;
  examples: string;
  accentText: string;
  softSurface: string;
  activeBorder: string;
  dotColor: string;
}[] = [
  {
    key: 'Creational',
    count: '05',
    numericCount: 5,
    examples: 'Singleton · Factory · Builder',
    accentText: 'text-purple-700 dark:text-purple-300',
    softSurface:
      'from-purple-50 via-white to-violet-50/70 dark:from-purple-950/40 dark:via-[#11131a] dark:to-violet-950/25',
    activeBorder: 'border-purple-300/80 dark:border-purple-700/60',
    dotColor: 'text-purple-500/80 dark:text-purple-400/70',
  },
  {
    key: 'Structural',
    count: '07',
    numericCount: 7,
    examples: 'Adapter · Decorator · Facade',
    accentText: 'text-blue-700 dark:text-blue-300',
    softSurface:
      'from-blue-50 via-white to-sky-50/70 dark:from-blue-950/40 dark:via-[#11131a] dark:to-sky-950/25',
    activeBorder: 'border-blue-300/80 dark:border-blue-700/60',
    dotColor: 'text-blue-500/80 dark:text-blue-400/70',
  },
  {
    key: 'Behavioral',
    count: '11',
    numericCount: 11,
    examples: 'Observer · Strategy · Command',
    accentText: 'text-orange-700 dark:text-orange-300',
    softSurface:
      'from-orange-50 via-white to-amber-50/70 dark:from-orange-950/35 dark:via-[#11131a] dark:to-amber-950/20',
    activeBorder: 'border-orange-300/80 dark:border-orange-700/60',
    dotColor: 'text-orange-500/80 dark:text-orange-400/70',
  },
];

function CategoryMotif({ category, active }: { category: PatternCategory; active: boolean }) {
  if (category === 'Creational') {
    return (
      <svg
        viewBox="0 0 120 120"
        fill="none"
        aria-hidden="true"
        className={`h-24 w-24 transition-all duration-500 ${active ? 'scale-105 opacity-95' : 'scale-95 opacity-55'}`}
      >
        <rect x="18" y="54" width="38" height="38" rx="8" stroke="currentColor" strokeWidth="2" />
        <rect x="42" y="34" width="38" height="38" rx="8" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth="2" />
        <rect x="64" y="18" width="38" height="38" rx="8" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="2" />
      </svg>
    );
  }
  if (category === 'Structural') {
    return (
      <svg
        viewBox="0 0 120 120"
        fill="none"
        aria-hidden="true"
        className={`h-24 w-24 transition-all duration-500 ${active ? 'scale-105 opacity-95' : 'scale-95 opacity-55'}`}
      >
        <circle cx="32" cy="36" r="14" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="2" />
        <circle cx="88" cy="36" r="14" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth="2" />
        <circle cx="60" cy="86" r="16" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="2" />
        <path d="M46 36h28M40 48l12 24M80 48L68 72" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
      className={`h-24 w-24 transition-all duration-500 ${active ? 'scale-105 opacity-95' : 'scale-95 opacity-55'}`}
    >
      <circle cx="24" cy="60" r="10" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="2" />
      <circle cx="94" cy="30" r="9" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="2" />
      <circle cx="94" cy="60" r="9" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="2" />
      <circle cx="94" cy="90" r="9" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="2" />
      <path d="M34 57L84 32M34 60h50M34 63l50 25" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

const STEPS = [
  {
    number: '01',
    title: 'Paste code or describe a problem',
    body: 'Drop in a snippet or explain what you are building.',
  },
  {
    number: '02',
    title: 'Click Analyze',
    body: 'PatternPilot checks your code or matches your problem.',
  },
  {
    number: '03',
    title: 'Get a clear explanation',
    body: 'See the pattern, why it fits, and a simple diagram.',
  },
];

const MODES = [
  {
    index: '01',
    title: 'Identify patterns',
    detail: 'Python, Java, JavaScript, or C++',
    path: '/app?tab=identify',
  },
  {
    index: '02',
    title: 'Get recommendations',
    detail: 'Plain-English problem to working code',
    path: '/app?tab=recommend',
  },
  {
    index: '03',
    title: 'Refactor messy code',
    detail: 'Anti-patterns and side-by-side rewrite',
    path: '/app?tab=antipatterns',
  },
  {
    index: '04',
    title: 'Developer API',
    detail: 'Key auth, rate limits, and OpenAPI 3.1',
    path: '/docs',
  },
];

export function HomePage({ onNavigate }: HomePageProps) {
  const heroRef = useRef<HTMLElement>(null);
  const [activeFamily, setActiveFamily] = useState<PatternCategory | null>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const imageY = useTransform(scrollYProgress, [0, 1], [0, 46]);
  const imageScale = useTransform(scrollYProgress, [0, 1], [1, 1.05]);

  return (
    <div className="bg-[var(--surface-canvas)]">
      {/* 1. Architectural Split Hero */}
      <section ref={heroRef} className="relative overflow-hidden border-b hairline-rule bg-drafting-grid">
        <div className="mx-auto grid max-w-6xl items-end gap-12 px-5 pt-16 pb-14 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:pt-24 lg:pb-20">
          <div className="lg:col-span-6 lg:pb-4">
            <h1 className="font-display text-[clamp(2.4rem,4.4vw,3.75rem)] font-extrabold leading-[1.15] tracking-[-0.03em] text-slate-950 dark:text-white">
              <span className="block">
                <MaskedWord delay={0.04}>Find</MaskedWord>{' '}
                <MaskedWord delay={0.09}>the</MaskedWord>{' '}
                <MaskedWord delay={0.14}>right</MaskedWord>
              </span>
              <span className="block">
                <MaskedWord
                  delay={0.2}
                  className="animate-gradient-drift bg-gradient-to-r from-violet-600 via-indigo-500 to-blue-600 bg-clip-text text-transparent dark:from-violet-400 dark:via-indigo-400 dark:to-blue-400"
                >
                  design
                </MaskedWord>{' '}
                <MaskedWord
                  delay={0.25}
                  className="animate-gradient-drift bg-gradient-to-r from-violet-600 via-indigo-500 to-blue-600 bg-clip-text text-transparent dark:from-violet-400 dark:via-indigo-400 dark:to-blue-400"
                >
                  pattern,
                </MaskedWord>
              </span>
              <span className="block">
                <MaskedWord delay={0.31}>instantly</MaskedWord>
              </span>
            </h1>

            <Reveal immediate delay={0.34} y={14} className="mt-10 flex flex-wrap items-center gap-5">
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 420, damping: 26 }}
                onClick={() => onNavigate('/app')}
                className="group inline-flex items-center gap-2.5 rounded-xl bg-slate-950 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 dark:bg-white dark:text-slate-950 dark:hover:bg-violet-300 dark:focus-visible:ring-offset-[#090a0e] whitespace-nowrap"
              >
                <span>Try it now</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </motion.button>

              <a
                href="/patterns"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/patterns');
                }}
                className="group relative py-2 text-sm font-semibold text-slate-700 transition-colors hover:text-slate-950 dark:text-slate-300 dark:hover:text-white whitespace-nowrap"
              >
                <span>All 23 patterns</span>
                <span className="absolute inset-x-0 bottom-1 h-px origin-left scale-x-0 bg-slate-950 transition-transform duration-200 group-hover:scale-x-100 dark:bg-white" />
              </a>
            </Reveal>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.72, delay: 0.14, ease: PREMIUM_EASE }}
            className="lg:col-span-6"
          >
            <div className="overflow-hidden rounded-2xl border hairline-rule bg-[var(--surface-elevated)] shadow-xl shadow-slate-900/5 dark:shadow-black/40">
              <div className="overflow-hidden">
                <motion.img
                  style={{ y: imageY, scale: imageScale }}
                  src="/src/assets/images/hero_pattern_blueprint_1797783681922.jpg"
                  alt="Isometric illustration of interlocking geometric blocks representing reusable software design patterns"
                  referrerPolicy="no-referrer"
                  className="aspect-[16/10] w-full object-cover will-change-transform"
                />
              </div>
              <div className="flex items-center justify-between border-t hairline-rule px-5 py-3 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-mono tabular-nums">23 GoF patterns</span>
                <span>Python · Java · JavaScript · C++</span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. Interactive Expanding Pattern Families */}
      <section className="mx-auto max-w-6xl px-5 pt-12 pb-10 sm:px-6 lg:pt-14 lg:pb-12">
        <div
          onMouseLeave={() => setActiveFamily(null)}
          className="flex flex-col gap-4 lg:flex-row lg:items-stretch"
        >
          {CATEGORIES.map((cat) => {
            const isActive = activeFamily === cat.key;
            const hasSelection = activeFamily !== null;
            return (
              <button
                key={cat.key}
                type="button"
                onMouseEnter={() => setActiveFamily(cat.key)}
                onFocus={() => setActiveFamily(cat.key)}
                onBlur={() => setActiveFamily(null)}
                onClick={() => onNavigate(`/patterns?category=${cat.key}`)}
                className={`group relative flex min-h-[250px] flex-col justify-between overflow-hidden rounded-2xl border bg-gradient-to-br p-7 text-left transition-[flex-grow,border-color,box-shadow,background-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 lg:min-h-[272px] lg:min-w-0 lg:basis-0 ${
                  isActive
                    ? `lg:grow-[1.75] ${cat.softSurface} ${cat.activeBorder} shadow-lg shadow-slate-900/5 dark:shadow-black/30`
                    : 'lg:grow border-[var(--rule-hairline)] bg-[var(--surface-elevated)] hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <span
                    className={`font-mono text-3xl font-semibold tracking-tight tabular-nums transition-colors duration-300 ${
                      isActive || !hasSelection
                        ? cat.accentText
                        : 'text-slate-400/70 dark:text-slate-600'
                    }`}
                  >
                    {cat.count}
                  </span>
                  <div className={`pointer-events-none shrink-0 ${cat.dotColor}`}>
                    <CategoryMotif category={cat.key} active={isActive || !hasSelection} />
                  </div>
                </div>

                <div className="mt-6 flex flex-1 flex-col justify-end">
                  <div className="flex items-center justify-between gap-3">
                    <h2
                      className={`font-display text-2xl font-extrabold tracking-tight transition-colors duration-300 ${
                        isActive ? cat.accentText : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {cat.key}
                    </h2>
                    <ArrowUpRight
                      className={`h-5 w-5 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isActive
                          ? `${cat.accentText} translate-x-0.5 -translate-y-0.5`
                          : 'text-slate-400'
                      }`}
                    />
                  </div>

                  <p className="mt-2 min-h-[44px] text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {CATEGORY_META[cat.key].description}
                  </p>

                  <div
                    className={`mt-4 flex items-center justify-between gap-3 border-t hairline-rule pt-3 text-xs transition-opacity duration-300 ${
                      isActive || !hasSelection ? 'opacity-100' : 'opacity-65'
                    }`}
                  >
                    <span className="truncate font-mono text-slate-500 dark:text-slate-400">
                      {cat.examples}
                    </span>
                    <span className={`shrink-0 font-semibold whitespace-nowrap ${cat.accentText}`}>
                      Explore {cat.numericCount}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Asymmetric Editorial Story (paired neatly beneath family cards) */}
      <section className="mx-auto max-w-6xl px-5 pb-14 sm:px-6 lg:pb-16">
        <div className="border-t hairline-rule pt-10 lg:pt-12">
          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
            <Reveal className="lg:col-span-5">
              <div
                aria-hidden="true"
                className="mb-5 h-0.5 w-10 rounded-full bg-gradient-to-r from-violet-600 to-blue-500"
              />
              <h2 className="font-display text-3xl font-extrabold leading-tight tracking-[-0.025em] text-slate-950 [text-wrap:balance] sm:text-4xl dark:text-white">
                What is a design pattern?
              </h2>
              <p className="mt-4 max-w-md text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
                Like a <strong className="font-semibold text-slate-950 dark:text-white">reusable recipe</strong>, a design pattern is a proven blueprint programmers adapt to solve common problems cleanly.
              </p>
            </Reveal>

            <Reveal delay={0.08} className="lg:col-span-7">
              <div className="overflow-hidden rounded-2xl border hairline-rule bg-[var(--surface-elevated)] shadow-sm">
                <motion.img
                  whileHover={{ scale: 1.03 }}
                  transition={{ duration: 0.5, ease: PREMIUM_EASE }}
                  src="/src/assets/images/analogy_blueprint_desk_1797783683195.jpg"
                  alt="Overhead view of reusable geometric drafting stencils arranged neatly beside a blank notebook"
                  referrerPolicy="no-referrer"
                  className="aspect-[16/9] w-full object-cover"
                />
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 4. Ruled Horizontal Steps (no generic card grid) */}
      <section className="border-y hairline-rule bg-[var(--surface-subtle)]/70">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-6 lg:py-[72px]">
          <Reveal>
            <h2 className="font-display text-3xl font-extrabold tracking-[-0.025em] text-slate-950 dark:text-white">
              How it works
            </h2>
          </Reveal>

          <div className="mt-10 grid gap-10 md:grid-cols-3 md:gap-8">
            {STEPS.map((step, index) => (
              <div key={step.number} className="relative pt-6">
                <motion.div
                  aria-hidden="true"
                  initial={{ scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.65, delay: index * 0.12, ease: PREMIUM_EASE }}
                  className="absolute inset-x-0 top-0 h-px origin-left bg-slate-900/25 dark:bg-white/25"
                />
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.45, delay: index * 0.1 + 0.08, ease: PREMIUM_EASE }}
                >
                  <span className="font-mono text-xs font-semibold tabular-nums text-violet-600 dark:text-violet-400">
                    {step.number}
                  </span>
                  <h3 className="mt-3 font-display text-xl font-bold tracking-tight text-slate-950 dark:text-white">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {step.body}
                  </p>
                </motion.div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Interactive Mode Ledger (replaces 2x2 icon card boxes) */}
      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-6 lg:py-20">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          <Reveal className="lg:col-span-4">
            <h2 className="font-display text-3xl font-extrabold tracking-[-0.025em] text-slate-950 dark:text-white">
              Inside PatternPilot
            </h2>
          </Reveal>

          <div className="lg:col-span-8 border-t hairline-rule">
            {MODES.map((mode, idx) => (
              <motion.button
                key={mode.index}
                type="button"
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.4, delay: idx * 0.06, ease: PREMIUM_EASE }}
                onClick={() => onNavigate(mode.path)}
                className="group flex w-full items-center justify-between gap-6 border-b hairline-rule py-6 text-left transition-colors hover:bg-slate-950/[0.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet-500 dark:hover:bg-white/[0.025] sm:px-3"
              >
                <div className="flex items-baseline gap-6 sm:gap-10">
                  <span className="font-mono text-xs tabular-nums text-slate-400">
                    {mode.index}
                  </span>
                  <div>
                    <h3 className="font-display text-xl font-bold tracking-tight text-slate-950 transition-colors group-hover:text-violet-700 dark:text-white dark:group-hover:text-violet-300">
                      {mode.title}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                      {mode.detail}
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="h-5 w-5 shrink-0 text-slate-400 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-violet-600 dark:group-hover:text-violet-400" />
              </motion.button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

import { useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { FluidIrisCanvas } from '../components/FluidIrisCanvas';
import { HalftoneCube } from '../components/HalftoneCube';
import { EditionScrollPortal } from '../components/EditionScrollPortal';
import { MaskedWord, PREMIUM_EASE, Reveal } from '../components/MotionPrimitives';
import { PatternBlueprintShowcase } from '../components/PatternBlueprintShowcase';
import { PatternFamilyCards } from '../components/PatternFamilyCards';

interface HomePageProps {
  onNavigate: (path: string) => void;
}

const HOW_IT_WORKS = [
  {
    num: '01',
    title: 'Paste code or describe a problem',
    body: 'Drop in a snippet or explain what you are building.',
  },
  {
    num: '02',
    title: 'Click Analyze',
    body: 'PatternPilot checks your code or matches your problem.',
  },
  {
    num: '03',
    title: 'Get a clear explanation',
    body: 'See the pattern, why it fits, and a simple diagram.',
  },
];

type PreviewToken = {
  text: string;
  tone?: 'accent' | 'muted' | 'add' | 'del' | 'plain';
};

interface InsideItem {
  num: string;
  title: string;
  subtitle: string;
  meta: string;
  path: string;
  previewLabel: string;
  previewContext: string;
  previewLines: PreviewToken[][];
}

const INSIDE_LINKS: InsideItem[] = [
  {
    num: '01',
    title: 'Identify patterns',
    subtitle: 'Paste code in Python, Java, JavaScript, or C++',
    meta: '4 languages',
    path: '/app?tab=identify',
    previewLabel: 'Observer detected',
    previewContext: 'events.py',
    previewLines: [
      [{ text: 'class ', tone: 'accent' }, { text: 'EventBus:' }],
      [{ text: '  for ', tone: 'accent' }, { text: 'sub ' }, { text: 'in ', tone: 'accent' }, { text: 'self._subscribers:' }],
      [{ text: '    sub.notify(payload)', tone: 'muted' }],
      [{ text: '    # Match: 1-to-many broadcast', tone: 'muted' }],
    ],
  },
  {
    num: '02',
    title: 'Get recommendations',
    subtitle: 'Describe a problem in plain English to get working code',
    meta: 'Instant match',
    path: '/app?tab=recommend',
    previewLabel: 'Recommended · Strategy',
    previewContext: 'checkout.ts',
    previewLines: [
      [{ text: 'const ', tone: 'accent' }, { text: 'checkout = new Checkout()' }],
      [{ text: 'checkout.setStrategy(' }],
      [{ text: '  new CardPayment()', tone: 'add' }],
      [{ text: ')' }],
    ],
  },
  {
    num: '03',
    title: 'Refactor messy code',
    subtitle: 'Spot anti-patterns with a clean side-by-side rewrite',
    meta: 'Before & after',
    path: '/app?tab=antipatterns',
    previewLabel: 'Factory refactor',
    previewContext: 'export.js',
    previewLines: [
      [{ text: '- if (type === "pdf") buildPdf()', tone: 'del' }],
      [{ text: '- else if (type === "csv") buildCsv()', tone: 'del' }],
      [{ text: '+ const builder = exporters[type]', tone: 'add' }],
      [{ text: '+ return builder.create(report)', tone: 'add' }],
    ],
  },
  {
    num: '04',
    title: 'Developer API',
    subtitle: 'API key auth, rate limits, and OpenAPI 3.1 schema',
    meta: 'REST · JSON',
    path: '/docs',
    previewLabel: 'POST /api/v1/identify',
    previewContext: '200 OK',
    previewLines: [
      [{ text: '{' }],
      [{ text: '  "pattern": ', tone: 'muted' }, { text: '"Factory"', tone: 'accent' }, { text: ',' }],
      [{ text: '  "family": ', tone: 'muted' }, { text: '"Creational"', tone: 'plain' }, { text: ',' }],
      [{ text: '  "confidence": ', tone: 'muted' }, { text: '0.96', tone: 'add' }],
      [{ text: '}' }],
    ],
  },
];

function previewTokenClass(tone?: PreviewToken['tone']): string {
  switch (tone) {
    case 'accent':
      return 'text-[var(--accent)] font-medium';
    case 'add':
      return 'text-emerald-700 dark:text-[#d9e7b8]';
    case 'del':
      return 'text-rose-700/90 dark:text-[#e5a3a3]';
    case 'muted':
      return 'text-[#71717a] dark:text-[#8f897e]';
    default:
      return 'text-[#09090b] dark:text-[#f4f1ea]';
  }
}

export function HomePage({ onNavigate }: HomePageProps) {
  const prefersReduced = useReducedMotion();
  const heroRef = useRef<HTMLElement>(null);

  const [activeInsideIdx, setActiveInsideIdx] = useState(0);
  const activeInside = INSIDE_LINKS[activeInsideIdx];

  const { scrollYProgress: heroProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const smoothHeroProgress = useSpring(heroProgress, {
    stiffness: 140,
    damping: 26,
    mass: 0.3,
  });
  const heroCardScale = useTransform(smoothHeroProgress, [0, 1], prefersReduced ? [1, 1] : [1, 0.968]);
  const heroCardY = useTransform(smoothHeroProgress, [0, 1], prefersReduced ? [0, 0] : [0, 22]);
  const heroCopyY = useTransform(smoothHeroProgress, [0, 1], prefersReduced ? [0, 0] : [0, -26]);
  const heroCubeY = useTransform(smoothHeroProgress, [0, 1], prefersReduced ? [0, 0] : [0, -40]);

  return (
    <div className="bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
      {/* 1. Framed Luminous Iris Hero — concise original copy + new optical UI */}
      <section ref={heroRef} className="mx-auto max-w-[1280px] px-3 pt-2 sm:px-5 sm:pt-3">
        <motion.div
          style={{ scale: heroCardScale, y: heroCardY }}
          className="relative overflow-hidden rounded-[24px] bg-[#fafafa] text-[#09090b] ring-1 ring-inset ring-black/[0.08] shadow-[0_24px_60px_-34px_rgba(0,0,0,0.16)] sm:rounded-[28px] dark:bg-[var(--surface-canvas)] dark:text-white dark:ring-white/[0.11] dark:shadow-[0_28px_72px_-36px_rgba(0,0,0,0.85)] will-change-transform"
        >
          {/* Real-time pointer-reactive fluid obsidian light field */}
          <FluidIrisCanvas variant="hero" />
          {/* Ultra-fine filmic grain */}
          <div aria-hidden="true" className="ev-grain pointer-events-none absolute inset-0 z-[1]" />
          {/* Top 1px specular glass edge */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-12 top-0 z-[2] h-px bg-gradient-to-r from-transparent via-white/80 to-transparent dark:via-white/35"
          />

          <div className="relative z-10 mx-auto grid min-h-[500px] max-w-6xl items-center gap-8 px-6 py-16 sm:px-10 md:min-h-[580px] lg:grid-cols-12 lg:gap-6 lg:py-20">
            {/* Left: Crisp minimal headline + primary & quiet catalog actions */}
            <motion.div
              style={{ y: heroCopyY }}
              className="lg:col-span-6 will-change-transform"
            >
              <h1 className="font-display text-[clamp(2.85rem,5.4vw,4.6rem)] font-semibold leading-[1.03] tracking-[-0.042em] [text-wrap:balance]">
                <span className="block">
                  <MaskedWord delay={0.06} className="text-[#09090b] dark:text-white">Find the right</MaskedWord>
                </span>
                <span className="block">
                  <MaskedWord
                    delay={0.14}
                    className="text-[var(--accent)]"
                  >
                    design pattern,
                  </MaskedWord>
                </span>
                <span className="block">
                  <MaskedWord delay={0.22} className="text-[#09090b] dark:text-white">instantly</MaskedWord>
                </span>
              </h1>

              <Reveal immediate delay={0.3} y={12} className="mt-9 flex flex-wrap items-center gap-5">
                <motion.button
                  type="button"
                  whileHover={{ y: -2, scale: 1.015 }}
                  whileTap={{ scale: 0.97 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                  onClick={() => onNavigate('/app')}
                  className="group inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#09090b] px-6 text-[14px] font-semibold text-white shadow-[0_10px_24px_-10px_rgba(0,0,0,0.42)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fafafa] dark:bg-[var(--accent)] dark:text-[var(--accent-ink)] dark:shadow-[0_8px_28px_-10px_rgba(var(--accent-rgb),0.42)] dark:focus-visible:ring-offset-[var(--surface-canvas)]"
                >
                  <span>Open Pattern Lab</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </motion.button>
                <button
                  type="button"
                  onClick={() => onNavigate('/patterns')}
                  className="text-[14px] font-medium text-[#52525b] transition-colors hover:text-[var(--accent)] cursor-pointer rounded-full px-2 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] dark:text-white/75 dark:hover:text-[var(--accent)]"
                >
                  All 23 patterns
                </button>
              </Reveal>
            </motion.div>

            {/* Right: Interactive 3D Halftone Cube Sculpture */}
            <motion.div
              style={{ y: heroCubeY }}
              className="relative flex h-[280px] items-center justify-center sm:h-[340px] lg:col-span-6 lg:h-[420px] will-change-transform"
            >
              <HalftoneCube className="h-full w-full max-w-[460px]" />
            </motion.div>
          </div>
        </motion.div>
      </section>

      {/* 2. Three Pattern Family Cards (Creational · Structural · Behavioral) */}
      <section className="mx-auto max-w-6xl px-5 pt-16 pb-20 sm:px-6 sm:pt-20 sm:pb-24">
        <Reveal>
          <PatternFamilyCards onNavigate={onNavigate} />
        </Reveal>
      </section>

      {/* 3. What is a design pattern? + Free Interactive Blueprint Showcase */}
      <section className="relative overflow-x-clip px-5 py-20 sm:px-6 sm:py-24">
        {/* Full-bleed atmospheric palette backdrop */}
        <div
          aria-hidden="true"
          style={{
            background:
              'radial-gradient(ellipse 68% 78% at 6% 18%, rgba(var(--accent-rgb), 0.28) 0%, rgba(var(--accent-deep-rgb), 0.16) 36%, transparent 82%), radial-gradient(ellipse 58% 68% at 62% 10%, rgba(var(--accent-deep-rgb), 0.12) 0%, transparent 72%)',
          }}
          className="pointer-events-none absolute inset-0 -z-0"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[var(--surface-canvas)] to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[var(--surface-canvas)] to-transparent"
        />

        <div className="relative z-10 mx-auto w-full max-w-6xl">
          <Reveal className="grid items-center gap-6 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-7">
              <h2 className="font-display text-[clamp(2.25rem,4.3vw,3.35rem)] font-semibold leading-[1.06] tracking-[-0.038em] text-[#09090b] dark:text-white">
                What is a design pattern?
              </h2>
            </div>
            <p className="text-[15.5px] leading-relaxed text-[#52525b] lg:col-span-5 dark:text-[#a1a1aa]">
              Like a <strong className="font-semibold text-[#09090b] dark:text-white">reusable recipe</strong>, a design pattern is a proven blueprint programmers adapt to solve common problems cleanly.
            </p>
          </Reveal>

          <Reveal delay={0.08} className="mt-10">
            <PatternBlueprintShowcase />
          </Reveal>
        </div>
      </section>

      {/* 4. How it works (3 Clean Steps) */}
      <section className="mx-auto max-w-6xl px-5 pb-20 sm:px-6 sm:pb-28">
        <Reveal>
          <h2 className="font-display text-[clamp(1.85rem,3.2vw,2.35rem)] font-semibold tracking-[-0.03em] text-[#09090b] dark:text-white">
            How it works
          </h2>
        </Reveal>

        <div className="mt-10 grid gap-8 md:grid-cols-3 md:gap-10">
          {HOW_IT_WORKS.map((step, idx) => (
            <motion.div
              key={step.num}
              initial={prefersReduced ? false : { opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ delay: idx * 0.08, duration: 0.48, ease: PREMIUM_EASE }}
              className="group"
            >
              <motion.div
                aria-hidden="true"
                initial={prefersReduced ? false : { scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ delay: idx * 0.08, duration: 0.7, ease: PREMIUM_EASE }}
                style={{ originX: 0 }}
                className="mb-5 h-px w-full bg-[var(--rule-hairline)]"
              />
              <span className="font-mono text-[12px] font-medium tabular-nums text-[var(--accent)]">
                {step.num}
              </span>
              <h3 className="mt-2 font-display text-[18px] font-semibold tracking-[-0.02em] text-[#09090b] dark:text-white">
                {step.title}
              </h3>
              <p className="mt-1.5 text-[14px] leading-relaxed text-[#52525b] dark:text-[#a1a1aa]">
                {step.body}
              </p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* 4.5. Shopify-Editions-inspired Scroll-Choreographed Architectural Portal */}
      <EditionScrollPortal />

      {/* 5. Inside PatternPilot (4 Crisp Interactive Rows inside Glass Card) */}
      <section className="relative overflow-x-clip py-24 sm:py-32">
        {/* Full-bleed atmospheric Champagne Gold horizon wash */}
        <div
          aria-hidden="true"
          style={{
            background:
              'radial-gradient(ellipse 84% 64% at 50% 102%, rgba(var(--accent-rgb), 0.24) 0%, rgba(var(--accent-deep-rgb), 0.13) 40%, transparent 82%)',
          }}
          className="pointer-events-none absolute inset-0"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[var(--surface-canvas)] to-transparent"
        />

        <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-6">
          <div className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left column: Clear heading + always-visible live code preview */}
            <Reveal className="flex flex-col justify-between gap-8 lg:col-span-5">
              <div>
                <h2 className="font-display text-[clamp(2.2rem,3.8vw,3rem)] font-semibold leading-[1.06] tracking-[-0.036em] text-[#09090b] [text-wrap:balance] dark:text-white">
                  Inside PatternPilot
                </h2>
                <p className="mt-3 max-w-[38ch] text-[15px] leading-relaxed text-[#52525b] dark:text-[#a1a1aa]">
                  Four focused tools built to take you from an unfamiliar snippet to clean, documented architecture.
                </p>
              </div>

              {/* Always-visible, stable-height preview card anchored seamlessly to the active row */}
              <div className="relative overflow-hidden rounded-[22px] border border-black/[0.08] bg-white/90 p-5 shadow-[0_22px_54px_-26px_rgba(0,0,0,0.16)] backdrop-blur-xl dark:border-[rgba(var(--accent-rgb),0.22)] dark:bg-[#11100e]/95 dark:shadow-[0_26px_64px_-26px_rgba(0,0,0,0.88)]">
                {/* Subtle top specular hairline */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-[rgba(var(--accent-rgb),0.55)] to-transparent"
                />

                <div className="flex items-center justify-between gap-3 border-b border-black/[0.06] pb-3 dark:border-white/[0.08]">
                  <span className="truncate font-mono text-[12px] font-medium text-[var(--accent)]">
                    {activeInside.previewLabel}
                  </span>
                  <span className="shrink-0 font-mono text-[11px] tabular-nums text-[#71717a] dark:text-[#8f897e]">
                    {activeInside.previewContext}
                  </span>
                </div>

                <div className="mt-3.5 min-h-[120px] flex flex-col justify-center">
                  <AnimatePresence mode="wait">
                    <motion.pre
                      key={activeInside.num}
                      initial={prefersReduced ? false : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReduced ? undefined : { opacity: 0, y: -6 }}
                      transition={{ duration: 0.18, ease: PREMIUM_EASE }}
                      className="overflow-x-auto font-mono text-[12.5px] leading-[1.7] tracking-[-0.01em]"
                    >
                      {activeInside.previewLines.map((tokens, lineIdx) => (
                        <div key={lineIdx} className="whitespace-pre">
                          {tokens.map((tok, tokIdx) => (
                            <span key={tokIdx} className={previewTokenClass(tok.tone)}>
                              {tok.text}
                            </span>
                          ))}
                        </div>
                      ))}
                    </motion.pre>
                  </AnimatePresence>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-black/[0.06] pt-3 text-[12px] dark:border-white/[0.08]">
                  <span className="font-mono tabular-nums text-[#71717a] dark:text-[#8f897e]">
                    {activeInside.num} / 0{INSIDE_LINKS.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate(activeInside.path)}
                    className="group/link inline-flex items-center gap-1 font-medium text-[#09090b] transition-colors hover:text-[var(--accent)] cursor-pointer rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] dark:text-[#e7e2d8] dark:hover:text-[var(--accent)]"
                  >
                    <span>Open tool</span>
                    <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5" />
                  </button>
                </div>
              </div>
            </Reveal>

            {/* Right column: Clean 4-row interactive directory with gliding gold highlight */}
            <div className="flex flex-col justify-center lg:col-span-7">
              <div className="divide-y divide-black/[0.08] border-y border-black/[0.08] dark:divide-white/[0.09] dark:border-white/[0.09]">
                {INSIDE_LINKS.map((item, idx) => {
                  const isActive = idx === activeInsideIdx;
                  return (
                    <button
                      key={item.num}
                      type="button"
                      onPointerEnter={() => setActiveInsideIdx(idx)}
                      onFocus={() => setActiveInsideIdx(idx)}
                      onClick={() => {
                        setActiveInsideIdx(idx);
                        onNavigate(item.path);
                      }}
                      className="group relative flex w-full items-center justify-between gap-5 px-4 py-6 text-left transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent)] sm:px-6 sm:py-7"
                    >
                      {/* Shared gliding highlight surface */}
                      {isActive && (
                        <motion.span
                          layoutId="inside-active-row"
                          aria-hidden="true"
                          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                          className="pointer-events-none absolute inset-0 bg-[rgba(var(--accent-rgb),0.075)] dark:bg-[rgba(var(--accent-rgb),0.09)]"
                        />
                      )}

                      <div className="relative z-10 flex items-start gap-5 sm:gap-6 min-w-0">
                        <span
                          className={`mt-1 shrink-0 font-mono text-[12px] font-medium tabular-nums transition-colors duration-200 ${
                            isActive
                              ? 'text-[var(--accent)]'
                              : 'text-[#71717a] dark:text-[#7c766c]'
                          }`}
                        >
                          {item.num}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                            <p
                              className={`font-display text-[19px] sm:text-[21px] font-semibold tracking-[-0.025em] transition-colors duration-200 ${
                                isActive
                                  ? 'text-[#09090b] dark:text-white'
                                  : 'text-[#3f3f46] dark:text-[#c7c2b9]'
                              }`}
                            >
                              {item.title}
                            </p>
                            <span className="font-mono text-[11.5px] text-[#71717a] dark:text-[#8f897e]">
                              {item.meta}
                            </span>
                          </div>
                          <p className="mt-1 text-[14px] leading-relaxed text-[#52525b] dark:text-[#a1a1aa]">
                            {item.subtitle}
                          </p>
                        </div>
                      </div>

                      <span
                        aria-hidden="true"
                        className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-all duration-200 ${
                          isActive
                            ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] shadow-[0_6px_18px_-6px_rgba(var(--accent-rgb),0.6)]'
                            : 'border-black/[0.1] bg-transparent text-[#71717a] dark:border-white/[0.14] dark:text-[#9c9589]'
                        }`}
                      >
                        <ArrowUpRight
                          className={`h-4 w-4 transition-transform duration-200 ${
                            isActive ? 'translate-x-[1px] -translate-y-[1px]' : ''
                          }`}
                        />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion, type MotionValue } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { PREMIUM_EASE } from './MotionPrimitives';
import { SpotlightCard } from './SpotlightCard';
import { useTheme } from '../context/ThemeContext';

type BlueprintId = 'factory' | 'facade' | 'strategy';

interface BlueprintExample {
  id: BlueprintId;
  name: string;
  family: 'Creational' | 'Structural' | 'Behavioral';
  useCase: string;
  callerLabel: string;
  callerSub: string;
  interfaceLabel: string;
  interfaceSub: string;
  variants: [string, string, string];
  takeaway: string;
  accentText: string;
  accentDot: string;
  accentBorder: string;
  accentSoftBg: string;
  haloBgDark: string;
  haloBgLight: string;
  lineColorDark: string;
  lineColorLight: string;
  glowColorDark: string;
  glowColorLight: string;
  cardShadowDark: string;
  cardShadowLight: string;
  progressGradientDark: string;
  progressGradientLight: string;
}

const DEFAULT_BLUEPRINT_THEME = {
  accentText: 'text-[var(--accent)]',
  accentDot: 'bg-[var(--accent)]',
  accentBorder: 'border-[rgba(var(--accent-rgb),0.45)]',
  accentSoftBg: 'bg-[#f4f4f5] dark:bg-[var(--surface-elevated)]/95',
  haloBgDark:
    'radial-gradient(ellipse at 50% 50%, rgba(var(--accent-rgb),0.16) 0%, rgba(var(--accent-deep-rgb),0.07) 48%, transparent 74%)',
  haloBgLight:
    'radial-gradient(ellipse at 50% 50%, rgba(var(--accent-rgb),0.12) 0%, rgba(var(--accent-deep-rgb),0.04) 50%, transparent 76%)',
  lineColorDark: 'var(--accent)',
  lineColorLight: 'var(--accent)',
  glowColorDark: 'rgba(var(--accent-rgb), 0.16)',
  glowColorLight: 'rgba(var(--accent-rgb), 0.11)',
  cardShadowDark: '0 14px 36px -16px rgba(var(--accent-rgb), 0.28)',
  cardShadowLight: '0 12px 28px -18px rgba(var(--accent-rgb), 0.22)',
  progressGradientDark: 'linear-gradient(90deg, transparent 0%, var(--accent) 50%, transparent 100%)',
  progressGradientLight: 'linear-gradient(90deg, transparent 0%, var(--accent) 50%, transparent 100%)',
};

export const BLUEPRINTS: BlueprintExample[] = [
  {
    id: 'factory',
    name: 'Factory',
    family: 'Creational',
    useCase: 'Report exports',
    callerLabel: 'ReportApp',
    callerSub: 'requests file',
    interfaceLabel: 'Exporter',
    interfaceSub: 'reusable blueprint',
    variants: ['PDF', 'CSV', 'HTML'],
    takeaway: 'Create new formats without changing app logic',
    ...DEFAULT_BLUEPRINT_THEME,
  },
  {
    id: 'facade',
    name: 'Facade',
    family: 'Structural',
    useCase: 'Order fulfillment',
    callerLabel: 'OrderAPI',
    callerSub: 'calls place()',
    interfaceLabel: 'OrderFacade',
    interfaceSub: 'reusable blueprint',
    variants: ['Billing', 'Inventory', 'Shipping'],
    takeaway: 'Hide complex subsystems behind one simple entry point',
    ...DEFAULT_BLUEPRINT_THEME,
  },
  {
    id: 'strategy',
    name: 'Strategy',
    family: 'Behavioral',
    useCase: 'Checkout payments',
    callerLabel: 'Checkout',
    callerSub: 'calls pay()',
    interfaceLabel: 'PaymentRule',
    interfaceSub: 'reusable blueprint',
    variants: ['Card', 'PayPal', 'Crypto'],
    takeaway: 'Swap payment methods without rewriting checkout',
    ...DEFAULT_BLUEPRINT_THEME,
  },
];

const VARIANT_Y = [46, 120, 194] as const;
const AUTO_MS = 4800;

interface PatternBlueprintShowcaseProps {
  controlledIndex?: number;
  onSelectIndex?: (idx: number) => void;
  scrollProgress?: MotionValue<number>;
}

export function PatternBlueprintShowcase({
  controlledIndex,
  onSelectIndex,
  scrollProgress,
}: PatternBlueprintShowcaseProps = {}) {
  const prefersReduced = useReducedMotion();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [internalIdx, setInternalIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  const isControlled = typeof controlledIndex === 'number';
  const activeIdx = isControlled ? controlledIndex : internalIdx;
  const setActiveIdx = (idx: number) => {
    if (onSelectIndex) onSelectIndex(idx);
    if (!isControlled) setInternalIdx(idx);
  };

  const active = BLUEPRINTS[activeIdx];
  const cardShadow = isDark ? active.cardShadowDark : active.cardShadowLight;
  const stageHalo = isDark ? active.haloBgDark : active.haloBgLight;
  const lineColor = isDark ? active.lineColorDark : active.lineColorLight;
  const glowColor = isDark ? active.glowColorDark : active.glowColorLight;
  const progressGradient = isDark ? active.progressGradientDark : active.progressGradientLight;

  useEffect(() => {
    if (isControlled || paused || prefersReduced) return;
    const id = window.setInterval(() => {
      setInternalIdx((prev) => (prev + 1) % BLUEPRINTS.length);
    }, AUTO_MS);
    return () => window.clearInterval(id);
  }, [isControlled, paused, prefersReduced, activeIdx]);

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <SpotlightCard
        glowColor={glowColor}
        className="overflow-hidden rounded-[24px] border border-black/[0.08] bg-white/88 shadow-[0_24px_64px_-28px_rgba(0,0,0,0.16)] backdrop-blur-xl dark:border-white/[0.11] dark:bg-[var(--surface-elevated)]/92 dark:shadow-[0_32px_90px_-32px_rgba(0,0,0,0.92)]"
      >
        {/* Top specular hairline or scroll-linked chapter progress rail */}
        {scrollProgress ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-[3] h-[3px] bg-black/[0.05] dark:bg-white/[0.08]"
          >
            <motion.div
              className="h-full origin-left"
              style={{ scaleX: scrollProgress, background: lineColor }}
            />
          </div>
        ) : (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-12 top-0 z-[2] h-px opacity-75 transition-all duration-300"
            style={{ background: progressGradient }}
          />
        )}

        {/* Header: Blueprint switcher tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.06] px-6 py-4 dark:border-white/[0.08]">
          <div role="tablist" aria-label="Design pattern examples" className="inline-flex items-center gap-1.5">
            {BLUEPRINTS.map((bp, idx) => {
              const isSelected = idx === activeIdx;
              return (
                <button
                  key={bp.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveIdx(idx)}
                  className={`relative overflow-hidden rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                    isSelected
                      ? 'text-[var(--accent-ink)]'
                      : 'text-[#52525b] hover:text-[#09090b] dark:text-[#a1a1aa] dark:hover:text-white'
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="blueprint-pill-bg"
                      transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                      style={{ background: isDark ? bp.lineColorDark : bp.lineColorLight }}
                      className="absolute inset-0 rounded-full shadow-[0_6px_18px_-6px_rgba(var(--accent-rgb),0.45)]"
                    />
                  )}
                  <span className="relative z-10">{bp.name}</span>
                </button>
              );
            })}
          </div>

          <span className="hidden text-[13px] text-[#52525b] sm:inline dark:text-[#a1a1aa]">
            {active.useCase}
          </span>
        </div>

        {/* Main Clean Glass Architectural Stage */}
        <div className="relative overflow-hidden bg-[#fafafa]/70 px-5 py-10 sm:px-8 sm:py-12 lg:px-14 lg:py-14 dark:bg-[var(--surface-canvas)]/75">
          <motion.div
            key={`halo-${active.id}-${isDark ? 'd' : 'l'}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.45 }}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-75"
            style={{ background: stageHalo }}
          />

          {/* Subtle auto-advance hairline along bottom of header (uncontrolled mode only) */}
          {!isControlled && !paused && !prefersReduced && (
            <motion.span
              key={`prog-${active.id}-${activeIdx}`}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: AUTO_MS / 1000, ease: 'linear' }}
              style={{ originX: 0, background: progressGradient }}
              className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px]"
            />
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={active.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25, ease: PREMIUM_EASE }}
              className="relative z-10 mx-auto max-w-4xl"
            >
              {/* Desktop schematic */}
              <div className="hidden h-[248px] w-full items-center justify-between gap-0 sm:flex">
                <div className="relative z-10 w-[164px] shrink-0 rounded-2xl border hairline-rule bg-[var(--surface-elevated)] p-4 shadow-lg lg:w-[196px] lg:p-5 dark:bg-[#111114]/92">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#71717a]">
                    Your code
                  </p>
                  <p className="mt-1.5 font-display text-base font-semibold text-[#09090b] dark:text-white">
                    {active.callerLabel}
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-[#52525b] dark:text-[#a1a1aa]">
                    {active.callerSub}
                  </p>
                </div>

                <svg
                  viewBox="0 0 96 248"
                  fill="none"
                  aria-hidden="true"
                  className="h-[248px] min-w-[36px] flex-1 overflow-visible"
                  preserveAspectRatio="none"
                >
                  <path
                    d="M 0 124 L 96 124"
                    stroke={lineColor}
                    strokeOpacity="0.28"
                    strokeWidth="1.5"
                  />
                  {!prefersReduced && (
                    <motion.path
                      d="M 0 124 L 96 124"
                      stroke={lineColor}
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeDasharray="18 78"
                      animate={{ strokeDashoffset: [96, 0] }}
                      transition={{ duration: 1.55, repeat: Infinity, ease: 'linear' }}
                    />
                  )}
                </svg>

                <div
                  style={{ boxShadow: cardShadow }}
                  className={`relative z-10 w-[196px] shrink-0 rounded-2xl border p-5 backdrop-blur-md lg:w-[236px] lg:p-6 ${active.accentBorder} ${active.accentSoftBg}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`font-mono text-[10.5px] font-semibold uppercase tracking-wider ${active.accentText}`}>
                      Pattern
                    </span>
                    <span className={`h-1.5 w-1.5 rounded-full ${active.accentDot}`} />
                  </div>
                  <p className="mt-2 font-display text-xl font-semibold tracking-tight text-[#09090b] dark:text-white">
                    {active.interfaceLabel}
                  </p>
                  <p className="mt-1 text-xs font-medium text-[#52525b] dark:text-white/70">
                    {active.interfaceSub}
                  </p>
                </div>

                <svg
                  viewBox="0 0 128 248"
                  fill="none"
                  aria-hidden="true"
                  className="h-[248px] min-w-[48px] flex-[1.3] overflow-visible"
                  preserveAspectRatio="none"
                >
                  {VARIANT_Y.map((ty, idx) => {
                    const targetY = ty + 4;
                    const d = `M 0 124 C 64 124, 64 ${targetY}, 128 ${targetY}`;
                    return (
                      <g key={ty}>
                        <path
                          d={d}
                          stroke={lineColor}
                          strokeOpacity="0.26"
                          strokeWidth="1.5"
                        />
                        {!prefersReduced && (
                          <motion.path
                            d={d}
                            stroke={lineColor}
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeDasharray="24 124"
                            animate={{ strokeDashoffset: [148, 0] }}
                            transition={{
                              duration: 1.85,
                              delay: idx * 0.28,
                              repeat: Infinity,
                              ease: 'linear',
                            }}
                          />
                        )}
                      </g>
                    );
                  })}
                </svg>

                <div className="relative z-10 flex h-[248px] w-[148px] shrink-0 flex-col justify-between py-[23px] lg:w-[176px]">
                  {active.variants.map((label, idx) => (
                    <motion.div
                      key={label}
                      initial={{ opacity: 0, x: 8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.24, delay: 0.06 + idx * 0.06, ease: PREMIUM_EASE }}
                      className="flex h-[54px] items-center justify-between rounded-xl border hairline-rule bg-[var(--surface-elevated)] px-4 shadow-md dark:bg-[#111114]/92"
                    >
                      <span className="font-mono text-sm font-medium text-[#09090b] dark:text-[#f4f4f5]">
                        {label}
                      </span>
                      <span
                        aria-hidden="true"
                        className={`h-1.5 w-1.5 rounded-full opacity-85 ${active.accentDot}`}
                      />
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* Compact mobile stacked layout */}
              <div className="flex flex-col items-center gap-3 sm:hidden">
                <div className="w-full rounded-xl border hairline-rule bg-[var(--surface-elevated)] px-4 py-3 text-center dark:bg-[#111114]">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#71717a]">
                    Your code
                  </p>
                  <p className="mt-0.5 font-display text-sm font-semibold text-[#09090b] dark:text-white">
                    {active.callerLabel}{' '}
                    <span className="font-mono text-xs font-normal text-[#71717a]">
                      · {active.callerSub}
                    </span>
                  </p>
                </div>

                <ArrowRight className="h-4 w-4 rotate-90 text-[#71717a]" aria-hidden="true" />

                <div className={`w-full rounded-xl border px-4 py-3.5 text-center ${active.accentBorder} ${active.accentSoftBg}`}>
                  <p className={`font-mono text-[10px] font-semibold uppercase tracking-wider ${active.accentText}`}>
                    Reusable Blueprint · {active.name}
                  </p>
                  <p className="mt-0.5 font-display text-base font-semibold text-[#09090b] dark:text-white">
                    {active.interfaceLabel}
                  </p>
                </div>

                <ArrowRight className="h-4 w-4 rotate-90 text-[#71717a]" aria-hidden="true" />

                <div className="grid w-full grid-cols-3 gap-2">
                  {active.variants.map((label) => (
                    <div
                      key={label}
                      className="rounded-xl border hairline-rule bg-[var(--surface-elevated)] px-2.5 py-2.5 text-center font-mono text-xs font-medium text-[#09090b] dark:bg-[#111114] dark:text-[#f4f4f5]"
                    >
                      {label}
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Bottom hairline metadata bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.06] px-6 py-4 text-[13px] text-[#52525b] dark:border-white/[0.08] dark:text-[#a1a1aa]">
          <span>{active.takeaway}</span>
          <span className={`text-[11px] font-semibold uppercase tracking-[0.08em] ${active.accentText}`}>
            {active.family}
          </span>
        </div>
      </SpotlightCard>
    </div>
  );
}

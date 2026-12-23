import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { PREMIUM_EASE } from './MotionPrimitives';

type BlueprintId = 'strategy' | 'observer' | 'factory';

interface BlueprintExample {
  id: BlueprintId;
  name: string;
  family: 'Behavioral' | 'Creational';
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
  lineColor: string;
  glowRgba: string;
  topBar: string;
}

const BLUEPRINTS: BlueprintExample[] = [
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
    accentText: 'text-orange-700 dark:text-orange-300',
    accentDot: 'bg-orange-500',
    accentBorder: 'border-orange-500/40 dark:border-orange-400/40',
    accentSoftBg: 'bg-orange-50/90 dark:bg-orange-500/12',
    lineColor: '#f97316',
    glowRgba: 'rgba(249, 115, 22, 0.16)',
    topBar: 'from-orange-500/15 via-orange-500 to-orange-500/15',
  },
  {
    id: 'observer',
    name: 'Observer',
    family: 'Behavioral',
    useCase: 'Live notifications',
    callerLabel: 'OrderFeed',
    callerSub: 'emits event',
    interfaceLabel: 'Subscriber',
    interfaceSub: 'reusable blueprint',
    variants: ['Email', 'SMS', 'Push'],
    takeaway: 'Notify every channel whenever new data arrives',
    accentText: 'text-violet-700 dark:text-violet-300',
    accentDot: 'bg-violet-500',
    accentBorder: 'border-violet-500/40 dark:border-violet-400/40',
    accentSoftBg: 'bg-violet-50/90 dark:bg-violet-500/12',
    lineColor: '#8b5cf6',
    glowRgba: 'rgba(139, 92, 246, 0.18)',
    topBar: 'from-violet-500/15 via-violet-500 to-violet-500/15',
  },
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
    accentText: 'text-blue-700 dark:text-blue-300',
    accentDot: 'bg-blue-500',
    accentBorder: 'border-blue-500/40 dark:border-blue-400/40',
    accentSoftBg: 'bg-blue-50/90 dark:bg-blue-500/12',
    lineColor: '#3b82f6',
    glowRgba: 'rgba(59, 130, 246, 0.18)',
    topBar: 'from-blue-500/15 via-blue-500 to-blue-500/15',
  },
];

const VARIANT_Y = [46, 120, 194] as const;

export function PatternBlueprintShowcase() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  const active = BLUEPRINTS[activeIdx];

  useEffect(() => {
    if (paused) return;
    const id = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % BLUEPRINTS.length);
    }, 4600);
    return () => window.clearInterval(id);
  }, [paused]);

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative overflow-hidden rounded-2xl border hairline-rule bg-[var(--surface-elevated)] shadow-xl shadow-slate-900/6 dark:shadow-black/50"
    >
      {/* Top chromatic accent hairline */}
      <div
        aria-hidden="true"
        className={`h-[2px] w-full bg-gradient-to-r transition-all duration-500 ${active.topBar}`}
      />

      {/* Header: Blueprint switcher tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b hairline-rule px-5 py-3.5">
        <div
          role="tablist"
          aria-label="Design pattern examples"
          className="flex items-center gap-1"
        >
          {BLUEPRINTS.map((bp, idx) => {
            const isSelected = idx === activeIdx;
            return (
              <button
                key={bp.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveIdx(idx)}
                className={`relative rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'text-slate-950 dark:text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {isSelected && (
                  <motion.span
                    layoutId="blueprint-tab-bg"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="absolute inset-0 rounded-lg border hairline-rule bg-[var(--surface-subtle)]"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 rounded-full transition-opacity ${bp.accentDot} ${
                      isSelected ? 'opacity-100' : 'opacity-35'
                    }`}
                  />
                  <span>{bp.name}</span>
                </span>
              </button>
            );
          })}
        </div>

        <span className="hidden font-mono text-[11px] text-slate-500 sm:inline dark:text-slate-400">
          {active.useCase}
        </span>
      </div>

      {/* Main Architectural Stage */}
      <div className="relative overflow-hidden bg-drafting-grid px-5 py-8 sm:px-8 sm:py-10 lg:px-14 lg:py-12">
        {/* Soft radial spotlight tied to active pattern accent */}
        <motion.div
          aria-hidden="true"
          animate={{
            background: `radial-gradient(480px circle at 50% 50%, ${active.glowRgba}, transparent 72%)`,
          }}
          transition={{ duration: 0.45 }}
          className="pointer-events-none absolute inset-0"
        />

        {/* Corner registration ticks matching Hero stage */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-3.5 h-3 w-3 border-l border-t border-slate-400/35"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3.5 top-3.5 h-3 w-3 border-r border-t border-slate-400/35"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3.5 left-3.5 h-3 w-3 border-b border-l border-slate-400/35"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3.5 right-3.5 h-3 w-3 border-b border-r border-slate-400/35"
        />

        <AnimatePresence mode="wait">
          <motion.div
            key={active.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: PREMIUM_EASE }}
            className="relative z-10 mx-auto max-w-4xl"
          >
            {/* Desktop interactive node-flow schematic */}
            <div className="hidden h-[248px] w-full items-center justify-between gap-0 sm:flex">
              {/* Column 1: Caller Node */}
              <div className="relative z-10 w-[164px] shrink-0 rounded-xl border hairline-rule bg-[var(--surface-elevated)]/95 p-4 shadow-sm backdrop-blur-sm lg:w-[196px] lg:p-5">
                <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Your code
                </p>
                <p className="mt-1.5 font-display text-base font-bold text-slate-950 dark:text-white">
                  {active.callerLabel}
                </p>
                <p className="mt-0.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                  {active.callerSub}
                </p>
              </div>

              {/* Connector 1: Caller -> Blueprint */}
              <svg
                viewBox="0 0 96 248"
                fill="none"
                aria-hidden="true"
                className="h-[248px] flex-1 min-w-[36px] overflow-visible"
                preserveAspectRatio="none"
              >
                <path
                  d="M 0 124 L 96 124"
                  stroke={active.lineColor}
                  strokeOpacity="0.3"
                  strokeWidth="1.5"
                />
                <motion.path
                  d="M 0 124 L 96 124"
                  stroke={active.lineColor}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeDasharray="16 80"
                  animate={{ strokeDashoffset: [96, 0] }}
                  transition={{ duration: 1.6, repeat: Infinity, ease: 'linear' }}
                />
              </svg>

              {/* Column 2: Shared Blueprint Interface Node (hero focal point) */}
              <div
                className={`relative z-10 w-[196px] shrink-0 rounded-2xl border-[1.5px] p-5 shadow-lg shadow-slate-950/5 backdrop-blur-md dark:shadow-black/40 lg:w-[236px] lg:p-6 ${active.accentBorder} ${active.accentSoftBg}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-mono text-[10.5px] font-semibold uppercase tracking-wider ${active.accentText}`}>
                    Pattern
                  </span>
                  <span className={`h-2 w-2 rounded-full ${active.accentDot}`} />
                </div>
                <p className="mt-2 font-display text-xl font-extrabold tracking-tight text-slate-950 dark:text-white">
                  {active.interfaceLabel}
                </p>
                <p className="mt-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                  {active.interfaceSub}
                </p>
              </div>

              {/* Connector 2: Blueprint -> 3 Interchangeable Variants */}
              <svg
                viewBox="0 0 128 248"
                fill="none"
                aria-hidden="true"
                className="h-[248px] flex-[1.3] min-w-[48px] overflow-visible"
                preserveAspectRatio="none"
              >
                {VARIANT_Y.map((ty, idx) => {
                  const targetY = ty + 4;
                  const d = `M 0 124 C 64 124, 64 ${targetY}, 128 ${targetY}`;
                  return (
                    <g key={ty}>
                      <path
                        d={d}
                        stroke={active.lineColor}
                        strokeOpacity="0.28"
                        strokeWidth="1.5"
                      />
                      <motion.path
                        d={d}
                        stroke={active.lineColor}
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeDasharray="22 126"
                        animate={{ strokeDashoffset: [148, 0] }}
                        transition={{
                          duration: 1.9,
                          delay: idx * 0.28,
                          repeat: Infinity,
                          ease: 'linear',
                        }}
                      />
                    </g>
                  );
                })}
              </svg>

              {/* Column 3: 3 Interchangeable Concrete Modules */}
              <div className="relative z-10 flex h-[248px] w-[148px] shrink-0 flex-col justify-between py-[23px] lg:w-[176px]">
                {active.variants.map((label, idx) => (
                  <motion.div
                    key={label}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.28, delay: 0.08 + idx * 0.07, ease: PREMIUM_EASE }}
                    className="flex h-[54px] items-center justify-between rounded-xl border hairline-rule bg-[var(--surface-elevated)]/95 px-4 shadow-sm backdrop-blur-sm"
                  >
                    <span className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {label}
                    </span>
                    <span
                      aria-hidden="true"
                      className={`h-2 w-2 rounded-full opacity-75 ${active.accentDot}`}
                    />
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Compact mobile stacked layout */}
            <div className="flex flex-col items-center gap-3 sm:hidden">
              <div className="w-full rounded-xl border hairline-rule bg-[var(--surface-elevated)] px-4 py-3 text-center">
                <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  Your code
                </p>
                <p className="mt-0.5 font-display text-sm font-bold text-slate-950 dark:text-white">
                  {active.callerLabel}{' '}
                  <span className="font-mono text-xs font-normal text-slate-500">
                    · {active.callerSub}
                  </span>
                </p>
              </div>

              <ArrowRight className="h-4 w-4 rotate-90 text-slate-400" aria-hidden="true" />

              <div className={`w-full rounded-xl border-[1.5px] px-4 py-3.5 text-center ${active.accentBorder} ${active.accentSoftBg}`}>
                <p className={`font-mono text-[10px] font-semibold uppercase tracking-wider ${active.accentText}`}>
                  Reusable Blueprint · {active.name}
                </p>
                <p className="mt-0.5 font-display text-base font-extrabold text-slate-950 dark:text-white">
                  {active.interfaceLabel}
                </p>
              </div>

              <ArrowRight className="h-4 w-4 rotate-90 text-slate-400" aria-hidden="true" />

              <div className="grid w-full grid-cols-3 gap-2">
                {active.variants.map((label) => (
                  <div
                    key={label}
                    className="rounded-xl border hairline-rule bg-[var(--surface-elevated)] px-2.5 py-2.5 text-center font-mono text-xs font-semibold text-slate-900 dark:text-slate-100"
                  >
                    {label}
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Crisp bottom hairline metadata bar matching HeroBlueprintStage */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t hairline-rule bg-[var(--surface-elevated)] px-5 py-3 text-xs text-slate-600 dark:text-slate-400">
        <span>{active.takeaway}</span>
        <span className={`font-mono text-[11px] font-medium ${active.accentText}`}>
          {active.family}
        </span>
      </div>
    </div>
  );
}

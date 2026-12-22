import { useRef, useState } from 'react';
import { motion, useMotionTemplate, useMotionValue, useSpring } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { CATEGORY_META, type PatternCategory } from '../../shared/patterns';
import { PREMIUM_EASE } from './MotionPrimitives';

interface FamilyConfig {
  key: PatternCategory;
  count: string;
  numericCount: number;
  examples: string;
  accentText: string;
  motifColor: string;
  topAccentGradient: string;
  borderGlowRgba: string;
  spotGlowRgba: string;
  spotGlowLightRgba: string;
}

const FAMILIES: FamilyConfig[] = [
  {
    key: 'Creational',
    count: '05',
    numericCount: 5,
    examples: 'Singleton · Factory · Builder',
    accentText: 'text-purple-700 dark:text-purple-300',
    motifColor: 'text-purple-500/80 dark:text-purple-400/80',
    topAccentGradient: 'from-transparent via-purple-500 to-transparent',
    borderGlowRgba: 'rgba(168, 85, 247, 0.55)',
    spotGlowRgba: 'rgba(168, 85, 247, 0.14)',
    spotGlowLightRgba: 'rgba(147, 51, 234, 0.08)',
  },
  {
    key: 'Structural',
    count: '07',
    numericCount: 7,
    examples: 'Adapter · Decorator · Facade',
    accentText: 'text-blue-700 dark:text-blue-300',
    motifColor: 'text-blue-500/80 dark:text-blue-400/80',
    topAccentGradient: 'from-transparent via-blue-500 to-transparent',
    borderGlowRgba: 'rgba(59, 130, 246, 0.55)',
    spotGlowRgba: 'rgba(59, 130, 246, 0.14)',
    spotGlowLightRgba: 'rgba(37, 99, 235, 0.08)',
  },
  {
    key: 'Behavioral',
    count: '11',
    numericCount: 11,
    examples: 'Observer · Strategy · Command',
    accentText: 'text-orange-700 dark:text-orange-300',
    motifColor: 'text-orange-500/80 dark:text-orange-400/80',
    topAccentGradient: 'from-transparent via-orange-500 to-transparent',
    borderGlowRgba: 'rgba(249, 115, 22, 0.52)',
    spotGlowRgba: 'rgba(249, 115, 22, 0.13)',
    spotGlowLightRgba: 'rgba(234, 88, 12, 0.075)',
  },
];

function CategoryMotif({ category, isActive }: { category: PatternCategory; isActive: boolean }) {
  const baseClass = `h-20 w-20 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
    isActive ? 'scale-[1.08] -translate-y-0.5' : 'scale-100'
  }`;

  if (category === 'Creational') {
    return (
      <svg viewBox="0 0 120 120" fill="none" aria-hidden="true" className={baseClass}>
        <rect x="18" y="54" width="38" height="38" rx="8" stroke="currentColor" strokeWidth="2.1" />
        <rect
          x="42"
          y="34"
          width="38"
          height="38"
          rx="8"
          fill="currentColor"
          fillOpacity={isActive ? 0.18 : 0.1}
          stroke="currentColor"
          strokeWidth="2.1"
          className="transition-[fill-opacity] duration-300"
        />
        <rect
          x="64"
          y="18"
          width="38"
          height="38"
          rx="8"
          fill="currentColor"
          fillOpacity={isActive ? 0.28 : 0.16}
          stroke="currentColor"
          strokeWidth="2.1"
          className="transition-[fill-opacity] duration-300"
        />
      </svg>
    );
  }
  if (category === 'Structural') {
    return (
      <svg viewBox="0 0 120 120" fill="none" aria-hidden="true" className={baseClass}>
        <circle
          cx="32"
          cy="36"
          r="14"
          fill="currentColor"
          fillOpacity={isActive ? 0.22 : 0.12}
          stroke="currentColor"
          strokeWidth="2.1"
          className="transition-[fill-opacity] duration-300"
        />
        <circle
          cx="88"
          cy="36"
          r="14"
          fill="currentColor"
          fillOpacity={isActive ? 0.18 : 0.1}
          stroke="currentColor"
          strokeWidth="2.1"
          className="transition-[fill-opacity] duration-300"
        />
        <circle
          cx="60"
          cy="86"
          r="16"
          fill="currentColor"
          fillOpacity={isActive ? 0.28 : 0.16}
          stroke="currentColor"
          strokeWidth="2.1"
          className="transition-[fill-opacity] duration-300"
        />
        <path
          d="M46 36h28M40 48l12 24M80 48L68 72"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 120 120" fill="none" aria-hidden="true" className={baseClass}>
      <circle
        cx="24"
        cy="60"
        r="10"
        fill="currentColor"
        fillOpacity={isActive ? 0.3 : 0.18}
        stroke="currentColor"
        strokeWidth="2.1"
        className="transition-[fill-opacity] duration-300"
      />
      <circle
        cx="94"
        cy="30"
        r="9"
        fill="currentColor"
        fillOpacity={isActive ? 0.2 : 0.12}
        stroke="currentColor"
        strokeWidth="2.1"
        className="transition-[fill-opacity] duration-300"
      />
      <circle
        cx="94"
        cy="60"
        r="9"
        fill="currentColor"
        fillOpacity={isActive ? 0.2 : 0.12}
        stroke="currentColor"
        strokeWidth="2.1"
        className="transition-[fill-opacity] duration-300"
      />
      <circle
        cx="94"
        cy="90"
        r="9"
        fill="currentColor"
        fillOpacity={isActive ? 0.2 : 0.12}
        stroke="currentColor"
        strokeWidth="2.1"
        className="transition-[fill-opacity] duration-300"
      />
      <path
        d="M34 57L84 32M34 60h50M34 63l50 25"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    </svg>
  );
}

function FamilyCard({
  family,
  isActive,
  isDimmed,
  onActivate,
  onDeactivate,
  onSelect,
}: {
  family: FamilyConfig;
  isActive: boolean;
  isDimmed: boolean;
  onActivate: () => void;
  onDeactivate: () => void;
  onSelect: () => void;
}) {
  const cardRef = useRef<HTMLButtonElement>(null);
  const mx = useMotionValue(160);
  const my = useMotionValue(120);
  const smoothX = useSpring(mx, { stiffness: 260, damping: 30 });
  const smoothY = useSpring(my, { stiffness: 260, damping: 30 });

  const borderGlow = useMotionTemplate`radial-gradient(240px circle at ${smoothX}px ${smoothY}px, ${family.borderGlowRgba}, transparent 72%)`;
  const darkSpot = useMotionTemplate`radial-gradient(260px circle at ${smoothX}px ${smoothY}px, ${family.spotGlowRgba}, transparent 70%)`;
  const lightSpot = useMotionTemplate`radial-gradient(260px circle at ${smoothX}px ${smoothY}px, ${family.spotGlowLightRgba}, transparent 70%)`;

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    mx.set(e.clientX - rect.left);
    my.set(e.clientY - rect.top);
  };

  return (
    <motion.button
      ref={cardRef}
      type="button"
      onPointerMove={handlePointerMove}
      onPointerEnter={onActivate}
      onFocus={onActivate}
      onBlur={onDeactivate}
      onClick={onSelect}
      animate={{
        y: isActive ? -3 : 0,
        opacity: isDimmed ? 0.68 : 1,
      }}
      transition={{ duration: 0.28, ease: PREMIUM_EASE }}
      className="group relative flex h-full w-full flex-col rounded-2xl p-px text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
    >
      {/* Static hairline frame */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-2xl border border-[var(--rule-hairline)] transition-colors duration-300 group-hover:border-transparent"
      />

      {/* Cursor-tracking colored border illumination (GPU opacity only) */}
      <div
        aria-hidden="true"
        style={{ opacity: isActive ? 1 : 0 }}
        className="pointer-events-none absolute inset-0 rounded-2xl transition-opacity duration-300"
      >
        <motion.div
          style={{ background: borderGlow }}
          className="h-full w-full rounded-2xl"
        />
      </div>

      {/* Fixed-geometry inner surface — text never reflows, height never jumps */}
      <div className="relative flex h-full min-h-[256px] w-full flex-col justify-between overflow-hidden rounded-[15px] bg-[var(--surface-elevated)] p-7 shadow-sm transition-shadow duration-300 group-hover:shadow-xl group-hover:shadow-slate-900/[0.06] dark:group-hover:shadow-black/50">
        {/* Top razor-thin accent sweep */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 h-px origin-center bg-gradient-to-r ${family.topAccentGradient} transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isActive ? 'scale-x-100 opacity-100' : 'scale-x-0 opacity-0'
          }`}
        />

        {/* Cursor-tracking ambient surface wash */}
        <motion.div
          aria-hidden="true"
          style={{ background: darkSpot, opacity: isActive ? 1 : 0 }}
          className="pointer-events-none absolute inset-0 hidden transition-opacity duration-300 dark:block"
        />
        <motion.div
          aria-hidden="true"
          style={{ background: lightSpot, opacity: isActive ? 1 : 0 }}
          className="pointer-events-none absolute inset-0 transition-opacity duration-300 dark:hidden"
        />

        {/* Top row: count + geometric motif */}
        <div className="relative z-10 flex items-start justify-between gap-4">
          <span
            className={`font-mono text-3xl font-semibold tracking-tight tabular-nums transition-opacity duration-300 ${family.accentText} ${
              isDimmed ? 'opacity-65' : 'opacity-100'
            }`}
          >
            {family.count}
          </span>
          <div className={`pointer-events-none shrink-0 ${family.motifColor}`}>
            <CategoryMotif category={family.key} isActive={isActive} />
          </div>
        </div>

        {/* Bottom row: title + description + footer metadata */}
        <div className="relative z-10 mt-6 flex flex-1 flex-col justify-end">
          <div className="flex items-center justify-between gap-3">
            <h2
              className={`font-display text-2xl font-extrabold tracking-tight transition-colors duration-300 ${
                isActive ? family.accentText : 'text-slate-900 dark:text-white'
              }`}
            >
              {family.key}
            </h2>
            <ArrowUpRight
              className={`h-5 w-5 shrink-0 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isActive
                  ? `${family.accentText} translate-x-0.5 -translate-y-0.5`
                  : 'text-slate-400'
              }`}
            />
          </div>

          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {CATEGORY_META[family.key].description}
          </p>

          <div className="mt-5 flex items-center justify-between gap-3 border-t hairline-rule pt-3.5 text-xs">
            <span className="truncate font-mono text-slate-500 dark:text-slate-400">
              {family.examples}
            </span>
            <span
              className={`shrink-0 font-semibold whitespace-nowrap transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                family.accentText
              } ${isActive ? 'translate-x-0.5' : ''}`}
            >
              Explore {family.numericCount}
            </span>
          </div>
        </div>
      </div>
    </motion.button>
  );
}

export function PatternFamilyCards({ onNavigate }: { onNavigate: (path: string) => void }) {
  const [activeFamily, setActiveFamily] = useState<PatternCategory | null>(null);

  return (
    <div
      onMouseLeave={() => setActiveFamily(null)}
      className="grid grid-cols-1 gap-4 md:grid-cols-3"
    >
      {FAMILIES.map((family) => (
        <FamilyCard
          key={family.key}
          family={family}
          isActive={activeFamily === family.key}
          isDimmed={activeFamily !== null && activeFamily !== family.key}
          onActivate={() => setActiveFamily(family.key)}
          onDeactivate={() => setActiveFamily(null)}
          onSelect={() => onNavigate(`/patterns?category=${family.key}`)}
        />
      ))}
    </div>
  );
}

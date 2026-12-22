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
  accentHoverText: string;
  motifColor: string;
  motifHoverColor: string;
  topAccentGradient: string;
  hoverTintLight: string;
  hoverShadowLight: string;
  borderGlowRgba: string;
  borderGlowLightRgba: string;
  spotGlowRgba: string;
  spotGlowLightRgba: string;
}

const FAMILIES: FamilyConfig[] = [
  {
    key: 'Creational',
    count: '05',
    numericCount: 5,
    examples: 'Singleton · Factory',
    accentText: 'text-purple-800 dark:text-purple-300',
    accentHoverText: 'text-purple-900 dark:text-purple-200',
    motifColor: 'text-purple-600/80 dark:text-purple-400/80',
    motifHoverColor: 'text-purple-700 dark:text-purple-300',
    topAccentGradient: 'from-purple-600/20 via-purple-600 to-purple-600/20 dark:from-transparent dark:via-purple-400 dark:to-transparent',
    hoverTintLight: 'bg-purple-50/75 dark:bg-[var(--surface-elevated)]',
    hoverShadowLight: 'shadow-lg shadow-purple-900/12 dark:shadow-xl dark:shadow-black/50',
    borderGlowRgba: 'rgba(168, 85, 247, 0.55)',
    borderGlowLightRgba: 'rgba(126, 34, 206, 0.85)',
    spotGlowRgba: 'rgba(168, 85, 247, 0.14)',
    spotGlowLightRgba: 'rgba(126, 34, 206, 0.17)',
  },
  {
    key: 'Structural',
    count: '07',
    numericCount: 7,
    examples: 'Adapter · Facade',
    accentText: 'text-blue-800 dark:text-blue-300',
    accentHoverText: 'text-blue-900 dark:text-blue-200',
    motifColor: 'text-blue-600/80 dark:text-blue-400/80',
    motifHoverColor: 'text-blue-700 dark:text-blue-300',
    topAccentGradient: 'from-blue-600/20 via-blue-600 to-blue-600/20 dark:from-transparent dark:via-blue-400 dark:to-transparent',
    hoverTintLight: 'bg-blue-50/75 dark:bg-[var(--surface-elevated)]',
    hoverShadowLight: 'shadow-lg shadow-blue-900/12 dark:shadow-xl dark:shadow-black/50',
    borderGlowRgba: 'rgba(59, 130, 246, 0.55)',
    borderGlowLightRgba: 'rgba(29, 78, 216, 0.85)',
    spotGlowRgba: 'rgba(59, 130, 246, 0.14)',
    spotGlowLightRgba: 'rgba(29, 78, 216, 0.16)',
  },
  {
    key: 'Behavioral',
    count: '11',
    numericCount: 11,
    examples: 'Observer · Strategy',
    accentText: 'text-orange-800 dark:text-orange-300',
    accentHoverText: 'text-orange-900 dark:text-orange-200',
    motifColor: 'text-orange-600/85 dark:text-orange-400/80',
    motifHoverColor: 'text-orange-700 dark:text-orange-300',
    topAccentGradient: 'from-orange-600/20 via-orange-600 to-orange-600/20 dark:from-transparent dark:via-orange-400 dark:to-transparent',
    hoverTintLight: 'bg-orange-50/80 dark:bg-[var(--surface-elevated)]',
    hoverShadowLight: 'shadow-lg shadow-orange-900/12 dark:shadow-xl dark:shadow-black/50',
    borderGlowRgba: 'rgba(249, 115, 22, 0.52)',
    borderGlowLightRgba: 'rgba(194, 65, 12, 0.85)',
    spotGlowRgba: 'rgba(249, 115, 22, 0.13)',
    spotGlowLightRgba: 'rgba(194, 65, 12, 0.16)',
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
  const borderGlowLight = useMotionTemplate`radial-gradient(280px circle at ${smoothX}px ${smoothY}px, ${family.borderGlowLightRgba}, transparent 72%)`;
  const darkSpot = useMotionTemplate`radial-gradient(260px circle at ${smoothX}px ${smoothY}px, ${family.spotGlowRgba}, transparent 70%)`;
  const lightSpot = useMotionTemplate`radial-gradient(280px circle at ${smoothX}px ${smoothY}px, ${family.spotGlowLightRgba}, transparent 72%)`;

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
        opacity: isDimmed ? 0.72 : 1,
      }}
      transition={{ duration: 0.28, ease: PREMIUM_EASE }}
      className="group relative flex h-full w-full flex-col rounded-2xl p-[1.5px] dark:p-px text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
    >
      {/* Static hairline frame */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-2xl border border-[var(--rule-hairline)] transition-colors duration-300 group-hover:border-transparent"
      />

      {/* Cursor-tracking colored border illumination (richer in light mode, glowing in dark mode) */}
      <div
        aria-hidden="true"
        style={{ opacity: isActive ? 1 : 0 }}
        className="pointer-events-none absolute inset-0 rounded-2xl transition-opacity duration-300"
      >
        <motion.div
          style={{ background: borderGlow }}
          className="hidden h-full w-full rounded-2xl dark:block"
        />
        <motion.div
          style={{ background: borderGlowLight }}
          className="h-full w-full rounded-2xl dark:hidden"
        />
      </div>

      {/* Fixed-geometry inner surface — text never reflows, height never jumps */}
      <div
        className={`relative flex h-full min-h-[256px] w-full flex-col justify-between overflow-hidden rounded-[14.5px] dark:rounded-[15px] p-7 transition-[background-color,box-shadow] duration-300 ${
          isActive
            ? `${family.hoverTintLight} ${family.hoverShadowLight}`
            : 'bg-[var(--surface-elevated)] shadow-sm'
        }`}
      >
        {/* Top accent sweep (2px crisp bar in light mode, razor 1px glow in dark mode) */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] dark:h-px origin-center bg-gradient-to-r ${family.topAccentGradient} transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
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
            className={`font-mono text-3xl font-semibold tracking-tight tabular-nums transition-colors duration-300 ${
              isActive ? family.accentHoverText : family.accentText
            } ${isDimmed ? 'opacity-65' : 'opacity-100'}`}
          >
            {family.count}
          </span>
          <div
            className={`pointer-events-none shrink-0 transition-colors duration-300 ${
              isActive ? family.motifHoverColor : family.motifColor
            }`}
          >
            <CategoryMotif category={family.key} isActive={isActive} />
          </div>
        </div>

        {/* Bottom row: title + description + footer metadata */}
        <div className="relative z-10 mt-6 flex flex-1 flex-col justify-end">
          <div className="flex items-center justify-between gap-3">
            <h2
              className={`font-display text-2xl font-extrabold tracking-tight transition-colors duration-300 ${
                isActive ? family.accentHoverText : 'text-slate-900 dark:text-white'
              }`}
            >
              {family.key}
            </h2>
            <ArrowUpRight
              className={`h-5 w-5 shrink-0 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isActive
                  ? `${family.accentHoverText} translate-x-0.5 -translate-y-0.5`
                  : 'text-slate-400'
              }`}
            />
          </div>

          <p
            className={`mt-2 text-sm leading-relaxed transition-colors duration-300 ${
              isActive
                ? 'text-slate-800 dark:text-slate-200'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {CATEGORY_META[family.key].description}
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t hairline-rule pt-3.5 text-xs">
            <span
              className={`font-mono text-[11.5px] whitespace-nowrap transition-colors duration-300 ${
                isActive
                  ? 'font-medium text-slate-700 dark:text-slate-300'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {family.examples}
            </span>
            <span
              className={`shrink-0 font-semibold whitespace-nowrap transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isActive ? `${family.accentHoverText} translate-x-0.5` : family.accentText
              }`}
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

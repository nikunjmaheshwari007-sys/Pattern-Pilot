import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowUpRight, Moon, Sun, Menu, X, LogOut, Clock, Bookmark, Search } from 'lucide-react';
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { PREMIUM_EASE } from './MotionPrimitives';

interface NavbarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  onOpenCommandPalette?: () => void;
}

const NAV_ITEMS = [
  { label: 'Home', path: '/' },
  { label: 'Pattern Lab', path: '/app' },
  { label: 'Patterns', path: '/patterns' },
  { label: 'API Docs', path: '/docs' },
];

const NAV_SPRING = { type: 'spring' as const, stiffness: 420, damping: 30, mass: 0.65 };

// Asymmetric viscous springs: leading edge surges ahead, trailing edge stretches & catches up
const LEAD_SPRING = { type: 'spring' as const, stiffness: 540, damping: 29, mass: 0.55 };
const TRAIL_SPRING = { type: 'spring' as const, stiffness: 280, damping: 26, mass: 0.72 };
const INSTANT_TRANSITION = { duration: 0 };

export function Navbar({ currentPath, onNavigate, onOpenCommandPalette }: NavbarProps) {
  const { theme, toggleTheme } = useTheme();
  const { user, profile, authReady, authBusy, signOutUser } = useAuth();
  const prefersReduced = useReducedMotion();

  const [navMenuOpen, setNavMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [hoveredPath, setHoveredPath] = useState<string | null>(null);
  const [logoHovered, setLogoHovered] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const [glintKey, setGlintKey] = useState(0);

  const navMenuRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const navRailRef = useRef<HTMLElement>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});

  // Track previous active target to determine travel direction & stretch physics
  const prevTargetRef = useRef<{ left: number; right: number; path: string | null }>({
    left: 0,
    right: 0,
    path: null,
  });
  const hasMeasuredRef = useRef(false);

  // Real GPU-composited viscous droplet edges
  const dropLeft = useMotionValue(0);
  const dropRight = useMotionValue(0);
  const dropOpacity = useMotionValue(0);
  const targetWidthMV = useMotionValue(0);

  // Derived droplet dimensions with volume-conserving squish (thins slightly while stretching)
  const dropWidth = useTransform([dropLeft, dropRight], ([l, r]: number[]) => Math.max(0, r - l));
  const dropScaleY = useTransform(
    [dropWidth, targetWidthMV],
    ([w, targetW]: number[]) => {
      if (!targetW || prefersReduced) return 1;
      const stretch = Math.max(0, w - targetW);
      return Math.max(0.88, 1 - stretch * 0.0022);
    }
  );
  // Boost subtle chromatic glow while droplet is physically stretched in transit
  const dropTransitGlow = useTransform(
    [dropWidth, targetWidthMV],
    ([w, targetW]: number[]) => {
      if (!targetW || prefersReduced) return 0;
      const stretch = Math.max(0, w - targetW);
      return Math.min(1, stretch / 34);
    }
  );

  // Secondary silky hover glass lens
  const hoverLeftRaw = useMotionValue(0);
  const hoverWidthRaw = useMotionValue(0);
  const hoverOpacityRaw = useMotionValue(0);
  const hoverLeft = useSpring(hoverLeftRaw, { stiffness: 460, damping: 34, mass: 0.6 });
  const hoverWidth = useSpring(hoverWidthRaw, { stiffness: 460, damping: 34, mass: 0.6 });
  const hoverOpacity = useSpring(hoverOpacityRaw, { stiffness: 360, damping: 32 });

  // Scroll-coupled refractive progress glint inside the floating glass capsule
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 260, damping: 34, mass: 0.4 });

  const measureLink = useCallback((path: string) => {
    const el = linkRefs.current[path];
    if (!el) return null;
    return {
      left: el.offsetLeft,
      right: el.offsetLeft + el.offsetWidth,
      width: el.offsetWidth,
    };
  }, []);

  const syncDroplet = useCallback(
    (path: string, instant: boolean) => {
      const rect = measureLink(path);
      if (!rect) {
        animate(dropOpacity, 0, instant ? INSTANT_TRANSITION : { duration: 0.18 });
        prevTargetRef.current = { left: 0, right: 0, path: null };
        return;
      }

      const prev = prevTargetRef.current;
      const shouldSnap = instant || !hasMeasuredRef.current || !prev.path || prefersReduced;

      targetWidthMV.set(rect.width);

      if (shouldSnap) {
        dropLeft.set(rect.left);
        dropRight.set(rect.right);
        dropOpacity.set(1);
      } else {
        const movingRight = rect.left > prev.left;
        const leftTransition = movingRight ? TRAIL_SPRING : LEAD_SPRING;
        const rightTransition = movingRight ? LEAD_SPRING : TRAIL_SPRING;

        animate(dropLeft, rect.left, leftTransition);
        animate(dropRight, rect.right, rightTransition);
        animate(dropOpacity, 1, { duration: 0.16 });

        if (prev.path !== path) {
          setGlintKey((k) => k + 1);
        }
      }

      hasMeasuredRef.current = true;
      prevTargetRef.current = { left: rect.left, right: rect.right, path };
    },
    [dropLeft, dropOpacity, dropRight, measureLink, prefersReduced, targetWidthMV]
  );

  // Sync droplet on route change
  useLayoutEffect(() => {
    syncDroplet(currentPath, !hasMeasuredRef.current);
  }, [currentPath, syncDroplet]);

  // Keep droplet locked pixel-tight during resize or webfont swap
  useEffect(() => {
    const rail = navRailRef.current;
    if (!rail) return;

    const ro = new ResizeObserver(() => {
      syncDroplet(currentPath, true);
    });
    ro.observe(rail);

    const onFontsReady = () => syncDroplet(currentPath, true);
    document.fonts?.ready.then(onFontsReady).catch(() => {});

    return () => ro.disconnect();
  }, [currentPath, syncDroplet]);

  // Update secondary hover glass lens
  useEffect(() => {
    if (!hoveredPath || hoveredPath === currentPath) {
      hoverOpacityRaw.set(0);
      return;
    }
    const rect = measureLink(hoveredPath);
    if (!rect) return;
    if (hoverOpacityRaw.get() < 0.05) {
      hoverLeftRaw.jump(rect.left);
      hoverWidthRaw.jump(rect.width);
      hoverLeft.jump(rect.left);
      hoverWidth.jump(rect.width);
    } else {
      hoverLeftRaw.set(rect.left);
      hoverWidthRaw.set(rect.width);
    }
    hoverOpacityRaw.set(1);
  }, [
    currentPath,
    hoverLeft,
    hoverLeftRaw,
    hoverOpacityRaw,
    hoverWidth,
    hoverWidthRaw,
    hoveredPath,
    measureLink,
  ]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setAvatarError(false);
  }, [user?.photoURL]);

  useEffect(() => {
    if (!navMenuOpen && !accountOpen) return;
    const onClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (navMenuOpen && navMenuRef.current && !navMenuRef.current.contains(target)) {
        setNavMenuOpen(false);
      }
      if (accountOpen && accountRef.current && !accountRef.current.contains(target)) {
        setAccountOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNavMenuOpen(false);
        setAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [navMenuOpen, accountOpen]);

  // Direct DOM CSS-var updates for silky 60fps cursor-tracking refraction (zero React re-renders)
  const handleBarPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const bar = barRef.current;
    if (!bar) return;
    const rect = bar.getBoundingClientRect();
    bar.style.setProperty('--bar-mx', `${e.clientX - rect.left}px`);
    bar.style.setProperty('--bar-my', `${e.clientY - rect.top}px`);
    bar.style.setProperty('--bar-hover', '1');
  };

  const handleBarPointerLeave = () => {
    barRef.current?.style.setProperty('--bar-hover', '0');
  };

  const handleRailPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const rail = navRailRef.current;
    if (!rail) return;
    const rect = rail.getBoundingClientRect();
    rail.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    rail.style.setProperty('--my', `${e.clientY - rect.top}px`);
    rail.style.setProperty('--lens-hover', '1');
  };

  const handleRailPointerLeave = () => {
    const rail = navRailRef.current;
    if (rail) {
      rail.style.setProperty('--lens-hover', '0');
    }
    setHoveredPath(null);
  };

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    setNavMenuOpen(false);
    setAccountOpen(false);
    onNavigate(path);
  };

  const setThemeMode = (target: 'light' | 'dark', e: React.MouseEvent<HTMLButtonElement>) => {
    if (theme !== target) toggleTheme(e);
  };

  const displayName =
    profile?.displayName || user?.displayName || user?.email?.split('@')[0] || 'Account';
  const initials =
    displayName
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || 'U';

  return (
    <header className="sticky top-0 z-40 pointer-events-none">
      <div
        className={`mx-auto transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          scrolled ? 'max-w-[960px] px-3 pt-2.5 sm:px-4' : 'max-w-6xl px-5 pt-0 sm:px-6'
        }`}
      >
        <div
          ref={barRef}
          onPointerMove={handleBarPointerMove}
          onPointerLeave={handleBarPointerLeave}
          className={`pointer-events-auto relative flex items-center justify-between gap-3 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            scrolled
              ? 'liquid-glass-bar h-[54px] rounded-full px-3 sm:px-3.5'
              : 'h-16 rounded-full border border-transparent bg-transparent px-0'
          }`}
        >
          {/* Scroll-linked refractive hairline running quietly along the bottom of the capsule */}
          <motion.span
            aria-hidden="true"
            style={{ scaleX: smoothProgress, transformOrigin: '0% 50%' }}
            className={`pointer-events-none absolute inset-x-6 bottom-0 h-[1.5px] rounded-full bg-gradient-to-r from-[#5b3df5]/0 via-[#5b3df5]/55 to-[#0891b2]/55 transition-opacity duration-300 dark:via-[#a796ff]/65 dark:to-[#22d3ee]/60 ${
              scrolled ? 'opacity-100' : 'opacity-0'
            }`}
          />

          {/* Left: Interactive geometric mark + crisp wordmark */}
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, '/')}
            onPointerEnter={() => setLogoHovered(true)}
            onPointerLeave={() => setLogoHovered(false)}
            className="group relative z-10 inline-flex items-center gap-2.5 text-[15.5px] font-semibold tracking-[-0.025em] text-[#0c0e1f] whitespace-nowrap shrink-0 rounded-full pl-1 pr-1.5 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8b73ff] dark:text-white"
          >
            <motion.span
              animate={logoHovered && !prefersReduced ? { scale: 1.08 } : { scale: 1 }}
              transition={NAV_SPRING}
              className="flex h-6 w-6 items-center justify-center rounded-[7px] bg-[#0c0e1f] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] transition-shadow duration-200 group-hover:shadow-[0_4px_14px_-3px_rgba(91,61,245,0.55)] dark:bg-white dark:text-[#010314] dark:group-hover:shadow-[0_4px_16px_-3px_rgba(167,150,255,0.7)]"
              aria-hidden="true"
            >
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="square"
              >
                <rect x="3" y="3" width="7" height="7" />
                <rect x="14" y="3" width="7" height="7" />
                <rect x="3" y="14" width="7" height="7" />
                <motion.g
                  animate={logoHovered && !prefersReduced ? { rotate: 90 } : { rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 20 }}
                  style={{ transformOrigin: '17.5px 17.5px' }}
                >
                  <path d="M14 17.5h7" />
                  <path d="M17.5 14v7" />
                </motion.g>
              </svg>
            </motion.span>
            <span className="transition-colors duration-200 group-hover:text-[#4f32e6] dark:group-hover:text-[#c8bcff]">
              PatternPilot
            </span>
          </a>

          {/* Center: Optical Liquid Glass navigation rail with viscous droplet lens */}
          <nav
            ref={navRailRef}
            aria-label="Main navigation"
            onPointerMove={handleRailPointerMove}
            onPointerLeave={handleRailPointerLeave}
            className={`relative z-10 hidden md:flex items-center gap-0.5 rounded-full p-1 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              scrolled
                ? 'border border-black/[0.055] bg-black/[0.025] shadow-[inset_0_1px_2px_rgba(12,14,31,0.05)] dark:border-white/[0.075] dark:bg-white/[0.035] dark:shadow-[inset_0_1px_2px_rgba(0,0,0,0.32)]'
                : 'liquid-glass-rail'
            }`}
          >
            {/* Secondary silky glass hover lens */}
            <motion.span
              aria-hidden="true"
              style={{
                left: hoverLeft,
                width: hoverWidth,
                opacity: hoverOpacity,
              }}
              className="liquid-glass-hover-lens pointer-events-none absolute top-1 bottom-1 z-[1] rounded-full"
            />

            {/* Primary viscous Liquid Glass droplet lens (asymmetric leading/trailing springs + volume squish) */}
            <motion.span
              aria-hidden="true"
              style={{
                left: dropLeft,
                width: dropWidth,
                opacity: dropOpacity,
                scaleY: dropScaleY,
              }}
              className="liquid-glass-droplet pointer-events-none absolute top-1 bottom-1 z-[2] overflow-hidden rounded-full will-change-[left,width,transform]"
            >
              {/* Subtle chromatic shimmer intensifies mid-glide as the droplet stretches */}
              <motion.span
                style={{ opacity: dropTransitGlow }}
                className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-r from-[#5b3df5]/20 via-transparent to-[#0891b2]/22 dark:from-[#a796ff]/30 dark:via-transparent dark:to-[#22d3ee]/30"
              />

              {/* Curved top meniscus light reflection */}
              <span className="pointer-events-none absolute inset-x-2 top-[1px] h-[42%] rounded-full bg-gradient-to-b from-white/70 to-transparent dark:from-white/30 dark:to-transparent" />

              {/* Traveling specular ribbon swept once on every tab switch */}
              <AnimatePresence>
                {glintKey > 0 && !prefersReduced && (
                  <motion.span
                    key={glintKey}
                    initial={{ x: '-110%', opacity: 0 }}
                    animate={{ x: '160%', opacity: [0, 0.9, 0] }}
                    transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
                    className="liquid-glass-droplet-glint pointer-events-none absolute inset-y-0 w-2/3"
                  />
                )}
              </AnimatePresence>

              {/* Subtle precision iris anchor hairline at bottom meniscus */}
              <span className="pointer-events-none absolute inset-x-0 bottom-[2px] mx-auto block h-[1.5px] w-4 rounded-full bg-[#5b3df5]/80 dark:bg-[#c8bcff]/90" />
            </motion.span>

            {NAV_ITEMS.map((item) => {
              const active = currentPath === item.path;
              const isHovered = hoveredPath === item.path;
              return (
                <a
                  key={item.path}
                  ref={(node) => {
                    linkRefs.current[item.path] = node;
                  }}
                  href={item.path}
                  onClick={(e) => handleLinkClick(e, item.path)}
                  onPointerEnter={() => setHoveredPath(item.path)}
                  onFocus={() => setHoveredPath(item.path)}
                  onBlur={() => setHoveredPath(null)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative z-10 rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8b73ff] ${
                    active
                      ? 'text-[#0c0e1f] font-semibold dark:text-white'
                      : isHovered
                        ? 'text-[#0c0e1f] dark:text-white'
                        : 'text-neutral-600 dark:text-[#a6a9c4]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Right: Optical glass quick menu + Account / Open app CTA */}
          <div className="relative z-10 flex items-center gap-2 shrink-0">
            <div className="relative flex items-center" ref={navMenuRef}>
              <motion.button
                type="button"
                whileHover={prefersReduced ? undefined : { scale: 1.06 }}
                whileTap={{ scale: 0.92 }}
                transition={NAV_SPRING}
                onClick={() => {
                  setAccountOpen(false);
                  setNavMenuOpen((v) => !v);
                }}
                aria-label={navMenuOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={navMenuOpen}
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border backdrop-blur-xl transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8b73ff] ${
                  navMenuOpen
                    ? 'border-[#5b3df5]/45 bg-[#5b3df5]/[0.12] text-[#4f32e6] shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_4px_12px_-4px_rgba(91,61,245,0.35)] dark:border-[#a796ff]/50 dark:bg-[#8b73ff]/[0.2] dark:text-[#e3dcff]'
                    : 'border-black/[0.09] bg-white/75 text-neutral-600 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] hover:border-black/[0.16] hover:bg-white/95 hover:text-[#0c0e1f] dark:border-white/[0.12] dark:bg-white/[0.06] dark:text-[#b2b5ce] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] dark:hover:border-white/[0.24] dark:hover:bg-white/[0.12] dark:hover:text-white'
                }`}
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={navMenuOpen ? 'close' : 'open'}
                    initial={{ rotate: navMenuOpen ? -90 : 90, opacity: 0, scale: 0.6 }}
                    animate={{ rotate: 0, opacity: 1, scale: 1 }}
                    exit={{ rotate: navMenuOpen ? 90 : -90, opacity: 0, scale: 0.6 }}
                    transition={{ duration: 0.14, ease: PREMIUM_EASE }}
                    className="flex items-center justify-center"
                  >
                    {navMenuOpen ? <X className="h-3.5 w-3.5" /> : <Menu className="h-3.5 w-3.5" />}
                  </motion.span>
                </AnimatePresence>
              </motion.button>

              <AnimatePresence>
                {navMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.96 }}
                    transition={{ type: 'spring', stiffness: 460, damping: 32, mass: 0.65 }}
                    style={{ transformOrigin: 'top right' }}
                    className="liquid-glass-popover absolute right-0 top-full mt-3 w-60 overflow-hidden rounded-2xl"
                  >
                    <div className="border-b hairline-rule p-1.5 md:hidden">
                      {NAV_ITEMS.map((item) => {
                        const active = currentPath === item.path;
                        return (
                          <a
                            key={item.path}
                            href={item.path}
                            onClick={(e) => handleLinkClick(e, item.path)}
                            aria-current={active ? 'page' : undefined}
                            className={`flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                              active
                                ? 'bg-black/[0.06] text-[#0c0e1f] dark:bg-white/[0.11] dark:text-white'
                                : 'text-neutral-600 hover:bg-black/[0.04] dark:text-[#9c9eb8] dark:hover:bg-white/[0.06]'
                            }`}
                          >
                            <span>{item.label}</span>
                            {active && (
                              <span
                                aria-hidden="true"
                                className="h-1.5 w-1.5 rounded-full bg-[#5b3df5] dark:bg-[#a796ff]"
                              />
                            )}
                          </a>
                        );
                      })}
                    </div>

                    <div className="border-b hairline-rule p-1.5">
                      {onOpenCommandPalette && (
                        <button
                          type="button"
                          onClick={() => {
                            setNavMenuOpen(false);
                            onOpenCommandPalette();
                          }}
                          className="flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-neutral-700 transition-colors hover:bg-black/[0.045] cursor-pointer dark:text-[#e2e3f4] dark:hover:bg-white/[0.07]"
                        >
                          <span className="inline-flex items-center gap-2.5">
                            <Search className="h-4 w-4 text-neutral-400" />
                            <span>Quick search</span>
                          </span>
                          <kbd className="rounded-md border hairline-rule bg-[var(--surface-subtle)]/80 px-1.5 py-0.5 font-mono text-[10px] text-neutral-500 dark:text-[#9c9eb8]">
                            ⌘K
                          </kbd>
                        </button>
                      )}
                      {user && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setNavMenuOpen(false);
                              onNavigate('/app?history=1');
                            }}
                            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-neutral-700 transition-colors hover:bg-black/[0.045] cursor-pointer dark:text-[#e2e3f4] dark:hover:bg-white/[0.07]"
                          >
                            <Clock className="h-4 w-4 text-neutral-400" />
                            <span>Saved history</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setNavMenuOpen(false);
                              onNavigate('/patterns?saved=1');
                            }}
                            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-neutral-700 transition-colors hover:bg-black/[0.045] cursor-pointer dark:text-[#e2e3f4] dark:hover:bg-white/[0.07]"
                          >
                            <Bookmark className="h-4 w-4 text-neutral-400" />
                            <span>Saved patterns</span>
                          </button>
                        </>
                      )}
                    </div>

                    <div className="p-3">
                      <p className="mb-2 px-1 text-xs font-medium text-neutral-500 dark:text-[#7f82a0]">
                        Appearance
                      </p>
                      <div
                        role="group"
                        aria-label="Theme mode"
                        className="grid grid-cols-2 rounded-full border hairline-rule bg-black/[0.035] p-0.5 dark:bg-white/[0.045]"
                      >
                        <button
                          type="button"
                          onClick={(e) => setThemeMode('light', e)}
                          aria-pressed={theme === 'light'}
                          className={`relative flex h-7 items-center justify-center gap-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                            theme === 'light'
                              ? 'text-[#0c0e1f]'
                              : 'text-neutral-500 hover:text-[#0c0e1f] dark:text-[#9c9eb8] dark:hover:text-white'
                          }`}
                        >
                          {theme === 'light' && (
                            <motion.span
                              layoutId="navbar-theme-pill"
                              transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                              className="absolute inset-0 rounded-full bg-white shadow-[0_1px_3px_rgba(12,14,31,0.1),inset_0_1px_0_#fff]"
                            />
                          )}
                          <Sun className="relative z-10 h-3 w-3" />
                          <span className="relative z-10">Light</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => setThemeMode('dark', e)}
                          aria-pressed={theme === 'dark'}
                          className={`relative flex h-7 items-center justify-center gap-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                            theme === 'dark'
                              ? 'text-white'
                              : 'text-neutral-500 hover:text-[#0c0e1f] dark:text-[#9c9eb8] dark:hover:text-white'
                          }`}
                        >
                          {theme === 'dark' && (
                            <motion.span
                              layoutId="navbar-theme-pill"
                              transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                              className="absolute inset-0 rounded-full bg-gradient-to-b from-white/20 to-[#5b3df5]/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]"
                            />
                          )}
                          <Moon className="relative z-10 h-3 w-3" />
                          <span className="relative z-10">Dark</span>
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {authReady && (
              <>
                {user ? (
                  <div className="relative flex items-center" ref={accountRef}>
                    <motion.button
                      type="button"
                      whileHover={prefersReduced ? undefined : { scale: 1.06 }}
                      whileTap={{ scale: 0.94 }}
                      transition={NAV_SPRING}
                      onClick={() => {
                        setNavMenuOpen(false);
                        setAccountOpen((v) => !v);
                      }}
                      aria-expanded={accountOpen}
                      aria-label="Account menu"
                      title={displayName}
                      className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-black/[0.1] bg-[var(--surface-elevated)] shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] transition-colors hover:border-[#8b73ff] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8b73ff] dark:border-white/[0.16]"
                    >
                      {user.photoURL && !avatarError ? (
                        <img
                          src={user.photoURL}
                          alt=""
                          referrerPolicy="no-referrer"
                          onError={() => setAvatarError(true)}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center bg-[#0c0e1f] text-[11px] font-bold text-white dark:bg-white dark:text-[#010314]">
                          {initials}
                        </span>
                      )}
                    </motion.button>

                    <AnimatePresence>
                      {accountOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: 8, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 4, scale: 0.96 }}
                          transition={{ type: 'spring', stiffness: 460, damping: 32, mass: 0.65 }}
                          style={{ transformOrigin: 'top right' }}
                          className="liquid-glass-popover absolute right-0 top-full mt-3 w-60 overflow-hidden rounded-2xl"
                        >
                          <div className="border-b hairline-rule px-4 py-3">
                            <p className="truncate text-sm font-semibold text-[#0c0e1f] dark:text-white">
                              {displayName}
                            </p>
                            <p className="truncate text-xs text-neutral-500 dark:text-[#9c9eb8]">
                              {user.email || user.phoneNumber}
                            </p>
                          </div>
                          <div className="p-1.5">
                            <button
                              type="button"
                              disabled={authBusy}
                              onClick={() => {
                                setAccountOpen(false);
                                void signOutUser();
                              }}
                              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-rose-600 transition-colors hover:bg-rose-50/80 disabled:opacity-50 cursor-pointer dark:text-rose-400 dark:hover:bg-rose-950/50"
                            >
                              <LogOut className="h-4 w-4" />
                              <span>Sign out</span>
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ) : (
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => onNavigate('/login')}
                      className="hidden rounded-full px-2.5 py-1 text-[13px] font-medium text-neutral-600 transition-colors hover:bg-black/[0.04] hover:text-[#0c0e1f] cursor-pointer sm:inline dark:text-[#b4b6cc] dark:hover:bg-white/[0.06] dark:hover:text-white"
                    >
                      Log in
                    </button>
                    <motion.button
                      type="button"
                      whileHover={prefersReduced ? undefined : { y: -1 }}
                      whileTap={{ scale: 0.96 }}
                      transition={NAV_SPRING}
                      onClick={() => onNavigate('/app')}
                      className="liquid-glass-cta group inline-flex h-8 items-center gap-1 rounded-full border border-black/[0.12] bg-[#0c0e1f] pl-3.5 pr-2.5 text-[12.5px] font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_4px_12px_-4px_rgba(12,14,31,0.35)] transition-colors hover:bg-[#191c3a] cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8b73ff] dark:border-white/[0.2] dark:bg-white/[0.11] dark:text-white dark:backdrop-blur-xl dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_4px_14px_-4px_rgba(109,74,255,0.4)] dark:hover:bg-white/[0.18]"
                    >
                      <span className="relative z-10">Open app</span>
                      <ArrowUpRight className="relative z-10 h-3.5 w-3.5 opacity-80 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-[1.5px] group-hover:-translate-y-[1.5px] group-hover:opacity-100" />
                    </motion.button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

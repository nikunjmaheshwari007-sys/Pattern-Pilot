import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

type Theme = 'light' | 'dark';

export interface PaletteConfig {
  id: 'gold';
  name: string;
  swatch: string;
  darkCanvas: string;
  darkElevated: string;
  darkSubtle: string;
  darkAccent: string;
  darkAccentDeep: string;
  darkAccentInk: string;
  lightAccent: string;
  lightAccentDeep: string;
  accentRgb: [number, number, number];
  accentDeepRgb: [number, number, number];
  baseDarkRgb: [number, number, number];
}

export const CHAMPAGNE_GOLD_PALETTE: PaletteConfig = {
  id: 'gold',
  name: 'Champagne Gold',
  swatch: '#e4cfa0',
  darkCanvas: '#070708',
  darkElevated: '#0f0e0d',
  darkSubtle: '#171512',
  darkAccent: '#e4cfa0',
  darkAccentDeep: '#b89352',
  darkAccentInk: '#070708',
  lightAccent: '#7d5f24',
  lightAccentDeep: '#9e7a34',
  accentRgb: [228, 207, 160],
  accentDeepRgb: [184, 147, 82],
  baseDarkRgb: [7, 7, 8],
};

export interface ThemeTransitionOrigin {
  x: number;
  y: number;
}

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: (origin?: ThemeTransitionOrigin | React.MouseEvent<HTMLElement>) => void;
  paletteConfig: PaletteConfig;
}

interface ViewTransitionLike {
  ready: Promise<void>;
  finished: Promise<void>;
  skipTransition?: () => void;
}

type DocumentWithVT = Document & {
  startViewTransition?: (callback: () => void) => ViewTransitionLike;
};

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

const STORAGE_KEY = 'patternpilot_theme';
const LIGHT_META_COLOR = '#fafafa';
const VT_DURATION_MS = 820;
const VT_EASING = 'cubic-bezier(0.16, 1, 0.3, 1)';
const FALLBACK_DURATION_MS = 780;
const RING_BASE_R = 160;
const SVG_NS = 'http://www.w3.org/2000/svg';

function applyThemeToDom(next: Theme) {
  const root = document.documentElement;
  root.classList.toggle('dark', next === 'dark');
  root.style.colorScheme = next;
  root.setAttribute('data-palette', 'gold');
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) {
    meta.content = next === 'dark' ? CHAMPAGNE_GOLD_PALETTE.darkCanvas : LIGHT_META_COLOR;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Ignore storage access errors
  }
}

function resolveOrigin(
  origin?: ThemeTransitionOrigin | React.MouseEvent<HTMLElement>
): ThemeTransitionOrigin {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  let x = vw * 0.85;
  let y = 36;

  if (origin && 'currentTarget' in origin && origin.currentTarget instanceof HTMLElement) {
    const rect = origin.currentTarget.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      x = rect.left + rect.width / 2;
      y = rect.top + rect.height / 2;
    } else if (typeof origin.clientX === 'number' && typeof origin.clientY === 'number') {
      x = origin.clientX;
      y = origin.clientY;
    }
  } else if (origin && 'x' in origin && 'y' in origin) {
    x = origin.x;
    y = origin.y;
  }

  return {
    x: Math.max(0, Math.min(vw, x)),
    y: Math.max(0, Math.min(vh, y)),
  };
}

function createSvgEl(tag: string, attrs: Record<string, string | number>) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

/**
 * Builds a crisp, GPU-snapshot-friendly molten Champagne Gold eclipse blade
 * centered precisely at (ox, oy) with radius RING_BASE_R.
 */
function buildEclipseRingOverlay(ox: number, oy: number, vw: number, vh: number, toLight: boolean) {
  const wrap = document.createElement('div');
  wrap.setAttribute('aria-hidden', 'true');
  Object.assign(wrap.style, {
    position: 'fixed',
    inset: '0',
    width: '100vw',
    height: '100vh',
    pointerEvents: 'none',
    zIndex: '2147483646',
  });
  wrap.style.setProperty('view-transition-name', 'theme-eclipse-ring');

  const svg = createSvgEl('svg', {
    width: vw,
    height: vh,
    viewBox: `0 0 ${vw} ${vh}`,
    fill: 'none',
  });
  Object.assign(svg.style, {
    display: 'block',
    width: '100%',
    height: '100%',
  });

  const defs = createSvgEl('defs', {});
  const haloId = 'pp-eclipse-halo';
  const haloGrad = createSvgEl('radialGradient', {
    id: haloId,
    cx: ox,
    cy: oy,
    r: RING_BASE_R + 34,
    gradientUnits: 'userSpaceOnUse',
  });
  if (toLight) {
    haloGrad.append(
      createSvgEl('stop', { offset: '0%', 'stop-color': '#e4cfa0', 'stop-opacity': '0' }),
      createSvgEl('stop', { offset: '62%', 'stop-color': '#d9b56a', 'stop-opacity': '0' }),
      createSvgEl('stop', { offset: '78%', 'stop-color': '#b88935', 'stop-opacity': '0.32' }),
      createSvgEl('stop', { offset: '83%', 'stop-color': '#fff8df', 'stop-opacity': '0.96' }),
      createSvgEl('stop', { offset: '88%', 'stop-color': '#c89b44', 'stop-opacity': '0.52' }),
      createSvgEl('stop', { offset: '100%', 'stop-color': '#e4cfa0', 'stop-opacity': '0' })
    );
  } else {
    haloGrad.append(
      createSvgEl('stop', { offset: '0%', 'stop-color': '#e4cfa0', 'stop-opacity': '0' }),
      createSvgEl('stop', { offset: '60%', 'stop-color': '#b89352', 'stop-opacity': '0' }),
      createSvgEl('stop', { offset: '78%', 'stop-color': '#e4cfa0', 'stop-opacity': '0.45' }),
      createSvgEl('stop', { offset: '83%', 'stop-color': '#fff9e6', 'stop-opacity': '1' }),
      createSvgEl('stop', { offset: '88%', 'stop-color': '#b89352', 'stop-opacity': '0.48' }),
      createSvgEl('stop', { offset: '100%', 'stop-color': '#e4cfa0', 'stop-opacity': '0' })
    );
  }
  defs.appendChild(haloGrad);
  svg.appendChild(defs);

  // Soft wide corona bloom band (zero blur filter = blazing fast)
  svg.appendChild(
    createSvgEl('circle', {
      cx: ox,
      cy: oy,
      r: RING_BASE_R + 34,
      fill: `url(#${haloId})`,
    })
  );

  // Mid molten amber-gold ring
  svg.appendChild(
    createSvgEl('circle', {
      cx: ox,
      cy: oy,
      r: RING_BASE_R,
      stroke: toLight ? '#a67c2e' : '#e4cfa0',
      'stroke-width': 6,
      'stroke-opacity': toLight ? 0.86 : 0.92,
    })
  );

  // Razor white-gold incandescent cutting edge
  svg.appendChild(
    createSvgEl('circle', {
      cx: ox,
      cy: oy,
      r: RING_BASE_R,
      stroke: '#fffaf0',
      'stroke-width': 2.2,
      'stroke-opacity': 0.98,
    })
  );

  // Secondary trailing harmonic echo ring
  svg.appendChild(
    createSvgEl('circle', {
      cx: ox,
      cy: oy,
      r: RING_BASE_R * 0.84,
      stroke: toLight ? '#9e7a34' : '#e4cfa0',
      'stroke-width': 1.25,
      'stroke-opacity': 0.42,
    })
  );

  // Outer vanguard filament
  svg.appendChild(
    createSvgEl('circle', {
      cx: ox,
      cy: oy,
      r: RING_BASE_R * 1.07,
      stroke: toLight ? '#c89b44' : '#f4e3b8',
      'stroke-width': 0.8,
      'stroke-opacity': 0.45,
      'stroke-dasharray': '10 14',
    })
  );

  // 36 crisp golden spark dots riding the exact wavefront perimeter
  for (let i = 0; i < 36; i++) {
    const angle = (i / 36) * Math.PI * 2 + ((i * 19) % 11) * 0.015;
    const jitter = ((i * 7) % 9) - 4;
    const r = RING_BASE_R + jitter * 3.1;
    const sx = ox + Math.cos(angle) * r;
    const sy = oy + Math.sin(angle) * r;
    const sr = i % 3 === 0 ? 2.4 : i % 2 === 0 ? 1.5 : 1.0;
    svg.appendChild(
      createSvgEl('circle', {
        cx: sx.toFixed(1),
        cy: sy.toFixed(1),
        r: sr,
        fill: i % 3 === 0 ? '#fffaf0' : toLight ? '#b88935' : '#e4cfa0',
        'fill-opacity': (0.58 + (i % 4) * 0.1).toFixed(2),
      })
    );
  }

  wrap.appendChild(svg);
  return wrap;
}

/**
 * Builds an ignition starburst + horizontal anamorphic lens flare at the exact clicked button.
 */
function buildFlareOverlay(ox: number, oy: number, vw: number, vh: number, toLight: boolean) {
  const wrap = document.createElement('div');
  wrap.setAttribute('aria-hidden', 'true');
  Object.assign(wrap.style, {
    position: 'fixed',
    inset: '0',
    width: '100vw',
    height: '100vh',
    pointerEvents: 'none',
    zIndex: '2147483647',
  });
  wrap.style.setProperty('view-transition-name', 'theme-eclipse-flare');

  const svg = createSvgEl('svg', {
    width: vw,
    height: vh,
    viewBox: `0 0 ${vw} ${vh}`,
    fill: 'none',
  });
  Object.assign(svg.style, {
    display: 'block',
    width: '100%',
    height: '100%',
  });

  const defs = createSvgEl('defs', {});
  const coreId = 'pp-flare-core';
  const coreGrad = createSvgEl('radialGradient', {
    id: coreId,
    cx: ox,
    cy: oy,
    r: 180,
    gradientUnits: 'userSpaceOnUse',
  });
  coreGrad.append(
    createSvgEl('stop', { offset: '0%', 'stop-color': '#fffdf5', 'stop-opacity': '0.96' }),
    createSvgEl('stop', { offset: '22%', 'stop-color': '#f0d89e', 'stop-opacity': '0.72' }),
    createSvgEl('stop', {
      offset: '55%',
      'stop-color': toLight ? '#c89b44' : '#b89352',
      'stop-opacity': '0.24',
    }),
    createSvgEl('stop', { offset: '100%', 'stop-color': '#e4cfa0', 'stop-opacity': '0' })
  );
  defs.appendChild(coreGrad);

  const streakId = 'pp-flare-streak';
  const streakGrad = createSvgEl('linearGradient', {
    id: streakId,
    x1: ox - 320,
    y1: oy,
    x2: ox + 320,
    y2: oy,
    gradientUnits: 'userSpaceOnUse',
  });
  streakGrad.append(
    createSvgEl('stop', { offset: '0%', 'stop-color': '#fffaf0', 'stop-opacity': '0' }),
    createSvgEl('stop', { offset: '50%', 'stop-color': '#fffdf5', 'stop-opacity': '0.95' }),
    createSvgEl('stop', { offset: '100%', 'stop-color': '#fffaf0', 'stop-opacity': '0' })
  );
  defs.appendChild(streakGrad);
  svg.appendChild(defs);

  // Soft radiant bloom
  svg.appendChild(
    createSvgEl('circle', {
      cx: ox,
      cy: oy,
      r: 180,
      fill: `url(#${coreId})`,
    })
  );

  // Anamorphic horizontal lens streak
  svg.appendChild(
    createSvgEl('rect', {
      x: ox - 320,
      y: oy - 1.5,
      width: 640,
      height: 3,
      fill: `url(#${streakId})`,
    })
  );

  // 12 crisp sunburst rays radiating from the ignition button
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const len = i % 2 === 0 ? 150 : 92;
    svg.appendChild(
      createSvgEl('line', {
        x1: (ox + Math.cos(a) * 6).toFixed(1),
        y1: (oy + Math.sin(a) * 6).toFixed(1),
        x2: (ox + Math.cos(a) * len).toFixed(1),
        y2: (oy + Math.sin(a) * len).toFixed(1),
        stroke: i % 2 === 0 ? '#fffaf0' : '#e4cfa0',
        'stroke-width': i % 2 === 0 ? 1.8 : 1.0,
        'stroke-opacity': i % 2 === 0 ? 0.88 : 0.55,
        'stroke-linecap': 'round',
      })
    );
  }

  wrap.appendChild(svg);
  return wrap;
}

/**
 * Lightweight zero-filter, zero-shadowBlur Canvas shockwave fallback
 * guaranteed to finish and flip the theme even if View Transitions are unsupported.
 */
function runCanvasShockwaveFallback(
  next: Theme,
  origin: ThemeTransitionOrigin,
  onCommit: () => void,
  isCurrent: () => boolean,
  onRegisterCleanup: (fn: () => void) => void
) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const maxR = Math.hypot(Math.max(origin.x, vw - origin.x), Math.max(origin.y, vh - origin.y)) + 80;
  const toLight = next === 'light';

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'fixed',
    inset: '0',
    width: '100vw',
    height: '100vh',
    pointerEvents: 'none',
    zIndex: '2147483647',
  });
  canvas.width = Math.max(1, Math.round(vw * dpr));
  canvas.height = Math.max(1, Math.round(vh * dpr));
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    onCommit();
    return;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const sparks = Array.from({ length: 48 }, (_, i) => ({
    angle: (i / 48) * Math.PI * 2 + (Math.random() - 0.5) * 0.18,
    speed: 0.78 + Math.random() * 0.45,
    length: 10 + Math.random() * 20,
    bright: i % 3 === 0,
  }));

  let rafId = 0;
  let commitTimer = 0;
  let killTimer = 0;
  let done = false;
  const t0 = performance.now();

  const finish = () => {
    if (done) return;
    done = true;
    if (rafId) cancelAnimationFrame(rafId);
    if (commitTimer) window.clearTimeout(commitTimer);
    if (killTimer) window.clearTimeout(killTimer);
    canvas.remove();
    onCommit();
  };

  onRegisterCleanup(finish);
  // Fail-safe guarantees theme flips and overlay never lingers even if rAF is throttled
  commitTimer = window.setTimeout(onCommit, 290);
  killTimer = window.setTimeout(finish, FALLBACK_DURATION_MS + 180);

  const draw = (now: number) => {
    if (done || !isCurrent()) {
      finish();
      return;
    }

    try {
      const raw = Math.max(0, Math.min(1, (now - t0) / FALLBACK_DURATION_MS));
      const eased = 1 - Math.pow(1 - raw, 4);
      const radius = eased * maxR;
      const fade = 1 - Math.pow(raw, 2.1);

      if (raw >= 0.28) {
        onCommit();
      }

      ctx.clearRect(0, 0, vw, vh);

      // Luminous radial tint veil at early ignition
      if (raw < 0.65) {
        const vp = raw / 0.65;
        const vAlpha = Math.sin(vp * Math.PI) * (toLight ? 0.52 : 0.48);
        const vg = ctx.createRadialGradient(origin.x, origin.y, 0, origin.x, origin.y, maxR * 0.9);
        if (toLight) {
          vg.addColorStop(0, `rgba(255, 250, 232, ${vAlpha.toFixed(3)})`);
          vg.addColorStop(0.55, `rgba(228, 207, 160, ${(vAlpha * 0.65).toFixed(3)})`);
          vg.addColorStop(1, 'rgba(228, 207, 160, 0)');
        } else {
          vg.addColorStop(0, `rgba(228, 207, 160, ${(vAlpha * 0.85).toFixed(3)})`);
          vg.addColorStop(0.45, `rgba(20, 16, 10, ${(vAlpha * 0.72).toFixed(3)})`);
          vg.addColorStop(1, 'rgba(7, 7, 8, 0)');
        }
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, vw, vh);
      }

      // Outer molten Champagne Gold halo stroke (no ctx.filter)
      ctx.beginPath();
      ctx.arc(origin.x, origin.y, Math.max(1, radius), 0, Math.PI * 2);
      ctx.strokeStyle = toLight
        ? `rgba(184, 137, 53, ${(fade * 0.42).toFixed(3)})`
        : `rgba(228, 207, 160, ${(fade * 0.44).toFixed(3)})`;
      ctx.lineWidth = 22 * fade + 4;
      ctx.stroke();

      // Core incandescent blade
      ctx.strokeStyle = `rgba(255, 250, 234, ${(fade * 0.96).toFixed(3)})`;
      ctx.lineWidth = 2.6 * fade + 0.8;
      ctx.stroke();

      // Trailing harmonic echo ring
      const echoR = Math.max(0, radius * 0.82);
      if (echoR > 8) {
        ctx.beginPath();
        ctx.arc(origin.x, origin.y, echoR, 0, Math.PI * 2);
        ctx.strokeStyle = toLight
          ? `rgba(158, 122, 52, ${(fade * 0.4).toFixed(3)})`
          : `rgba(228, 207, 160, ${(fade * 0.36).toFixed(3)})`;
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }

      // High-speed tangential golden spark streaks (no shadowBlur)
      for (let i = 0; i < sparks.length; i++) {
        const s = sparks[i];
        const rOuter = radius * s.speed;
        const rInner = Math.max(0, rOuter - s.length * (0.4 + fade * 0.8));
        ctx.beginPath();
        ctx.moveTo(origin.x + Math.cos(s.angle) * rInner, origin.y + Math.sin(s.angle) * rInner);
        ctx.lineTo(origin.x + Math.cos(s.angle) * rOuter, origin.y + Math.sin(s.angle) * rOuter);
        ctx.strokeStyle = s.bright
          ? `rgba(255, 250, 234, ${(fade * 0.95).toFixed(3)})`
          : toLight
            ? `rgba(176, 130, 46, ${(fade * 0.85).toFixed(3)})`
            : `rgba(228, 207, 160, ${(fade * 0.85).toFixed(3)})`;
        ctx.lineWidth = s.bright ? 2 : 1.2;
        ctx.stroke();
      }

      if (raw < 1) {
        rafId = requestAnimationFrame(draw);
      } else {
        finish();
      }
    } catch {
      finish();
    }
  };

  rafId = requestAnimationFrame(draw);
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // Ignore storage access errors
    }
    return 'dark';
  });

  const themeRef = useRef<Theme>(theme);
  const seqRef = useRef(0);
  const cleanupRef = useRef<(() => void) | null>(null);
  themeRef.current = theme;

  useEffect(() => {
    applyThemeToDom(theme);
  }, [theme]);

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
      cleanupRef.current = null;
      document.documentElement.removeAttribute('data-theme-switching');
      document.documentElement.removeAttribute('data-theme-transitioning');
    };
  }, []);

  const toggleTheme = useCallback(
    (originArg?: ThemeTransitionOrigin | React.MouseEvent<HTMLElement>) => {
      const next: Theme = themeRef.current === 'light' ? 'dark' : 'light';
      const root = document.documentElement;
      const toLight = next === 'light';
      const seq = ++seqRef.current;
      const origin = resolveOrigin(originArg);

      // Clean up any in-flight transition cleanly (spam-click safe)
      cleanupRef.current?.();
      cleanupRef.current = null;

      let committed = false;
      const commitTheme = () => {
        if (committed) return;
        committed = true;
        themeRef.current = next;
        try {
          flushSync(() => {
            applyThemeToDom(next);
            setTheme(next);
          });
        } catch {
          applyThemeToDom(next);
          setTheme(next);
        }
      };

      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      if (prefersReduced) {
        root.setAttribute('data-theme-transitioning', 'true');
        commitTheme();
        const timer = window.setTimeout(() => {
          if (seqRef.current === seq) {
            root.removeAttribute('data-theme-transitioning');
          }
        }, 320);
        cleanupRef.current = () => {
          window.clearTimeout(timer);
          root.removeAttribute('data-theme-transitioning');
        };
        return;
      }

      const docVT = document as DocumentWithVT;
      if (typeof docVT.startViewTransition === 'function') {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const maxR =
          Math.hypot(Math.max(origin.x, vw - origin.x), Math.max(origin.y, vh - origin.y)) + 48;

        let ringEl: HTMLDivElement | null = null;
        let flareEl: HTMLDivElement | null = null;
        let safetyTimer = 0;
        let killTimer = 0;
        let cleaned = false;

        const cleanup = () => {
          if (cleaned) return;
          cleaned = true;
          if (safetyTimer) window.clearTimeout(safetyTimer);
          if (killTimer) window.clearTimeout(killTimer);
          ringEl?.remove();
          flareEl?.remove();
          ringEl = null;
          flareEl = null;
          if (seqRef.current === seq) {
            root.removeAttribute('data-theme-switching');
          }
        };
        cleanupRef.current = cleanup;

        root.setAttribute('data-theme-switching', 'true');
        safetyTimer = window.setTimeout(commitTheme, 180);
        killTimer = window.setTimeout(cleanup, VT_DURATION_MS + 350);

        try {
          const vt = docVT.startViewTransition(() => {
            commitTheme();
            try {
              ringEl = buildEclipseRingOverlay(origin.x, origin.y, vw, vh, toLight);
              flareEl = buildFlareOverlay(origin.x, origin.y, vw, vh, toLight);
              document.body.appendChild(ringEl);
              document.body.appendChild(flareEl);
            } catch {
              // Ignore overlay DOM errors; live page transition still runs
            }
          });

          vt.ready
            .then(() => {
              if (seqRef.current !== seq) return;
              try {
                // 1) Live OLD page recoils backward into depth with cinematic exposure sweep
                document.documentElement.animate(
                  [
                    { transform: 'scale(1)', filter: 'brightness(1) saturate(1)' },
                    {
                      transform: 'scale(0.94)',
                      filter: toLight
                        ? 'brightness(1.36) saturate(0.65)'
                        : 'brightness(0.32) saturate(0.75)',
                    },
                  ],
                  {
                    duration: VT_DURATION_MS,
                    easing: VT_EASING,
                    fill: 'forwards',
                    pseudoElement: '::view-transition-old(root)',
                  }
                );

                // 2) Live NEW page slices open from the clicked button with brief golden bloom
                document.documentElement.animate(
                  [
                    {
                      clipPath: `circle(0px at ${origin.x}px ${origin.y}px)`,
                      filter: toLight
                        ? 'brightness(1.42) saturate(1.18)'
                        : 'brightness(1.32) contrast(1.08)',
                    },
                    {
                      clipPath: `circle(${Math.ceil(maxR)}px at ${origin.x}px ${origin.y}px)`,
                      filter: 'brightness(1) saturate(1) contrast(1)',
                    },
                  ],
                  {
                    duration: VT_DURATION_MS,
                    easing: VT_EASING,
                    fill: 'forwards',
                    pseudoElement: '::view-transition-new(root)',
                  }
                );

                // 3) Pixel-locked molten Champagne Gold eclipse blade rides the exact portal edge
                document.documentElement.animate(
                  [
                    {
                      transformOrigin: `${origin.x}px ${origin.y}px`,
                      transform: 'scale(0)',
                    },
                    {
                      transformOrigin: `${origin.x}px ${origin.y}px`,
                      transform: `scale(${(maxR / RING_BASE_R).toFixed(4)})`,
                    },
                  ],
                  {
                    duration: VT_DURATION_MS,
                    easing: VT_EASING,
                    fill: 'forwards',
                    pseudoElement: '::view-transition-new(theme-eclipse-ring)',
                  }
                );
                document.documentElement.animate(
                  [
                    { opacity: 1 },
                    { opacity: 1, offset: 0.62 },
                    { opacity: 0 },
                  ],
                  {
                    duration: VT_DURATION_MS,
                    easing: 'linear',
                    fill: 'forwards',
                    pseudoElement: '::view-transition-new(theme-eclipse-ring)',
                  }
                );

                // 4) Ignition starburst & anamorphic horizontal lens flare burst at button origin
                document.documentElement.animate(
                  [
                    {
                      transformOrigin: `${origin.x}px ${origin.y}px`,
                      transform: 'scale(0.18)',
                      opacity: 1,
                    },
                    {
                      transformOrigin: `${origin.x}px ${origin.y}px`,
                      transform: 'scale(1.15)',
                      opacity: 0.95,
                      offset: 0.28,
                    },
                    {
                      transformOrigin: `${origin.x}px ${origin.y}px`,
                      transform: 'scale(1.9)',
                      opacity: 0,
                    },
                  ],
                  {
                    duration: 500,
                    easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                    fill: 'forwards',
                    pseudoElement: '::view-transition-new(theme-eclipse-flare)',
                  }
                );
              } catch {
                // Pseudo-element animations unavailable; theme still switched cleanly
              }
            })
            .catch(() => {
              commitTheme();
            });

          vt.finished.finally(() => {
            cleanup();
          });
          return;
        } catch {
          cleanup();
          // Fall through to canvas shockwave fallback
        }
      }

      // Rock-solid canvas shockwave fallback when View Transitions are unavailable
      root.setAttribute('data-theme-switching', 'true');
      const finishFallbackCleanup = () => {
        if (seqRef.current === seq) {
          root.removeAttribute('data-theme-switching');
        }
      };
      runCanvasShockwaveFallback(
        next,
        origin,
        () => {
          commitTheme();
          requestAnimationFrame(finishFallbackCleanup);
        },
        () => seqRef.current === seq,
        (fn) => {
          cleanupRef.current = () => {
            fn();
            finishFallbackCleanup();
          };
        }
      );
    },
    []
  );

  return (
    <ThemeContext.Provider
      value={{
        theme,
        toggleTheme,
        paletteConfig: CHAMPAGNE_GOLD_PALETTE,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}

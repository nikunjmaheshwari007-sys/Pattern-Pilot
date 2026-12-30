import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

type Theme = 'light' | 'dark';

export interface ThemeTransitionOrigin {
  x: number;
  y: number;
}

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: (origin?: ThemeTransitionOrigin | React.MouseEvent<HTMLElement>) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

const STORAGE_KEY = 'patternpilot_theme';
const THEME_COLORS: Record<Theme, string> = {
  light: '#f7f6fc',
  dark: '#010314',
};
const WIPE_MS = 480;
const WIPE_EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';

function applyThemeToDom(next: Theme) {
  const root = document.documentElement;
  root.classList.toggle('dark', next === 'dark');
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = THEME_COLORS[next];
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Ignore storage access errors
  }
}

function resolveOrigin(
  origin?: ThemeTransitionOrigin | React.MouseEvent<HTMLElement>
): ThemeTransitionOrigin {
  if (origin && 'currentTarget' in origin && origin.currentTarget instanceof HTMLElement) {
    const rect = origin.currentTarget.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      return {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      };
    }
    return { x: origin.clientX, y: origin.clientY };
  }
  if (origin && 'x' in origin && 'y' in origin) {
    return { x: origin.x, y: origin.y };
  }
  return { x: window.innerWidth / 2, y: 0 };
}

function spawnIrisWaveRing(origin: ThemeTransitionOrigin, maxRadius: number, next: Theme) {
  const ring = document.createElement('div');
  ring.setAttribute('aria-hidden', 'true');
  ring.className = 'theme-iris-ring';
  const size = Math.ceil(maxRadius * 2);
  ring.style.width = `${size}px`;
  ring.style.height = `${size}px`;
  ring.style.left = `${origin.x}px`;
  ring.style.top = `${origin.y}px`;
  ring.style.borderColor =
    next === 'dark' ? 'rgba(167, 150, 255, 0.55)' : 'rgba(91, 61, 245, 0.42)';
  document.body.appendChild(ring);

  const anim = ring.animate(
    [
      { transform: 'translate(-50%, -50%) scale(0.01)', opacity: 0.9 },
      { transform: 'translate(-50%, -50%) scale(0.52)', opacity: 0.48, offset: 0.45 },
      { transform: 'translate(-50%, -50%) scale(1)', opacity: 0 },
    ],
    {
      duration: WIPE_MS + 40,
      easing: WIPE_EASE,
      fill: 'forwards',
    }
  );
  anim.onfinish = () => ring.remove();
  anim.oncancel = () => ring.remove();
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
  const fadingTimerRef = useRef<number | null>(null);
  const seqRef = useRef(0);
  themeRef.current = theme;

  useEffect(() => {
    applyThemeToDom(theme);
  }, [theme]);

  useEffect(() => {
    return () => {
      if (fadingTimerRef.current !== null) window.clearTimeout(fadingTimerRef.current);
      document.documentElement.removeAttribute('data-theme-switching');
      document.documentElement.removeAttribute('data-theme-transitioning');
    };
  }, []);

  const toggleTheme = useCallback(
    (originArg?: ThemeTransitionOrigin | React.MouseEvent<HTMLElement>) => {
      const next: Theme = themeRef.current === 'light' ? 'dark' : 'light';
      const root = document.documentElement;
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      if (prefersReduced) {
        applyThemeToDom(next);
        setTheme(next);
        return;
      }

      const startVT = (
        document as Document & {
          startViewTransition?: (cb: () => void) => {
            ready: Promise<void>;
            finished: Promise<void>;
          };
        }
      ).startViewTransition;

      if (typeof startVT !== 'function') {
        root.setAttribute('data-theme-transitioning', next);
        applyThemeToDom(next);
        setTheme(next);
        if (fadingTimerRef.current !== null) window.clearTimeout(fadingTimerRef.current);
        fadingTimerRef.current = window.setTimeout(() => {
          fadingTimerRef.current = null;
          root.removeAttribute('data-theme-transitioning');
        }, 280);
        return;
      }

      const origin = resolveOrigin(originArg);
      const maxRadius = Math.hypot(
        Math.max(origin.x, window.innerWidth - origin.x),
        Math.max(origin.y, window.innerHeight - origin.y)
      );
      const seq = ++seqRef.current;

      root.setAttribute('data-theme-switching', 'true');

      // Synchronous flushSync + useLayoutEffect canvases = ZERO rAF stall before wipe starts
      const transition = startVT.call(document, () => {
        flushSync(() => {
          applyThemeToDom(next);
          setTheme(next);
        });
      });

      transition.ready
        .then(() => {
          spawnIrisWaveRing(origin, maxRadius, next);
          root.animate(
            {
              clipPath: [
                `circle(0px at ${origin.x}px ${origin.y}px)`,
                `circle(${maxRadius}px at ${origin.x}px ${origin.y}px)`,
              ],
            },
            {
              duration: WIPE_MS,
              easing: WIPE_EASE,
              pseudoElement: '::view-transition-new(root)',
            }
          );
        })
        .catch(() => {
          // Ignore aborted transition when user toggles rapidly
        });

      transition.finished.finally(() => {
        if (seqRef.current === seq) {
          root.removeAttribute('data-theme-switching');
        }
      });
    },
    []
  );

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}

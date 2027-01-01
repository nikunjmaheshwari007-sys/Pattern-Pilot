import { useEffect, useRef } from 'react';
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { useTheme } from '../context/ThemeContext';

interface EmberParticle {
  x: number; // -1..1 normalized across width
  y: number; // 0..1 normalized vertically
  depth: number; // 0.3..1.0 parallax depth
  size: number;
  speed: number;
  drift: number;
  phase: number;
  bright: boolean;
}

const EMBER_COUNT = 88;
const CORNER_CALLOUTS = [
  { label: '05', name: 'Creational', className: 'left-5 top-8 sm:left-10 sm:top-12', dirX: -1, dirY: -1 },
  { label: '07', name: 'Structural', className: 'right-5 top-8 sm:right-10 sm:top-12 text-right', dirX: 1, dirY: -1 },
  { label: '11', name: 'Behavioral', className: 'left-5 bottom-10 sm:left-10 sm:bottom-14', dirX: -1, dirY: 1 },
  { label: '23', name: 'Blueprints', className: 'right-5 bottom-10 sm:right-10 sm:bottom-14 text-right', dirX: 1, dirY: 1 },
] as const;

/**
 * Shopify-Editions-inspired scroll-choreographed architectural portal.
 * Free natural scrolling (zero sticky mouse trap) with:
 * - Expanding chamfered vault aperture (clip-path inset + corner radius morph)
 * - Scroll-scrubbed 3D vanishing-point blueprint grid & drifting Champagne Gold embers
 * - Counter-rotating orbital astrolabe drafting rings echoing the hero cube compass
 * - Opposing horizontal kinetic display typography & glowing horizon hand-off seam
 */
export function EditionScrollPortal() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const prefersReduced = useReducedMotion();

  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scrollProgressRef = useRef(0);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
    mass: 0.35,
  });

  // Sync latest smooth scroll progress into a ref for 60fps canvas rendering (zero React re-renders)
  useEffect(() => {
    const unsubscribe = smoothProgress.on('change', (v) => {
      scrollProgressRef.current = v;
    });
    return unsubscribe;
  }, [smoothProgress]);

  // 1) Vault aperture opens edge-to-edge as the section glides into center, then gently narrows out
  const apertureClip = useTransform(
    smoothProgress,
    [0.06, 0.42, 0.68, 0.98],
    prefersReduced
      ? ['inset(0% 0% 0% 0% round 0px)', 'inset(0% 0% 0% 0% round 0px)', 'inset(0% 0% 0% 0% round 0px)', 'inset(0% 0% 0% 0% round 0px)']
      : [
          'inset(11% 14% 11% 14% round 40px)',
          'inset(0% 0% 0% 0% round 0px)',
          'inset(0% 0% 0% 0% round 0px)',
          'inset(8% 7% 4% 7% round 32px)',
        ]
  );

  // Subtle scale breathing on the vault backdrop
  const backdropScale = useTransform(
    smoothProgress,
    [0.05, 0.5, 0.95],
    prefersReduced ? [1, 1, 1] : [1.14, 1.0, 1.09]
  );

  // 2) Counter-rotating orbital astrolabe rings tied directly to scroll
  const outerRingRotate = useTransform(smoothProgress, [0, 1], prefersReduced ? [0, 0] : [-48, 52]);
  const innerRingRotate = useTransform(smoothProgress, [0, 1], prefersReduced ? [0, 0] : [72, -68]);
  const ringScale = useTransform(
    smoothProgress,
    [0.12, 0.48, 0.86],
    prefersReduced ? [1, 1, 1] : [0.76, 1.04, 1.24]
  );
  const ringOpacity = useTransform(
    smoothProgress,
    [0.08, 0.34, 0.68, 0.94],
    prefersReduced ? [0.7, 0.7, 0.7, 0.7] : [0.15, 0.95, 0.95, 0.2]
  );

  // 3) Opposing kinetic display headline tracks
  const topLineX = useTransform(smoothProgress, [0.12, 0.5, 0.9], prefersReduced ? [0, 0, 0] : [-88, 0, 62]);
  const bottomLineX = useTransform(smoothProgress, [0.12, 0.5, 0.9], prefersReduced ? [0, 0, 0] : [88, 0, -62]);
  const headlineScale = useTransform(
    smoothProgress,
    [0.12, 0.5, 0.88],
    prefersReduced ? [1, 1, 1] : [0.9, 1.03, 0.94]
  );
  const headlineOpacity = useTransform(
    smoothProgress,
    [0.14, 0.36, 0.68, 0.9],
    prefersReduced ? [1, 1, 1, 1] : [0.15, 1, 1, 0.2]
  );

  // 4) Subtitle & eyebrow reveal smoothly at center crest
  const centerCopyY = useTransform(smoothProgress, [0.22, 0.5, 0.78], prefersReduced ? [0, 0, 0] : [28, 0, -24]);
  const centerCopyOpacity = useTransform(
    smoothProgress,
    [0.2, 0.4, 0.64, 0.84],
    prefersReduced ? [1, 1, 1, 1] : [0, 1, 1, 0]
  );

  // 5) Glowing horizon ignition seam handing off into Inside PatternPilot
  const seamScaleX = useTransform(
    smoothProgress,
    [0.24, 0.6, 0.92],
    prefersReduced ? [1, 1, 1] : [0.08, 1, 0.4]
  );
  const seamOpacity = useTransform(
    smoothProgress,
    [0.2, 0.54, 0.82, 0.96],
    prefersReduced ? [0.7, 0.7, 0.7, 0.7] : [0, 1, 0.95, 0.25]
  );

  // 6) Architectural corner callout coordinates converging inward
  const cornerSpread = useTransform(smoothProgress, [0.15, 0.5, 0.88], prefersReduced ? [0, 0, 0] : [36, 0, -22]);
  const cornerNegX = useTransform(cornerSpread, (v) => -v);
  const cornerPosY = useTransform(cornerSpread, (v) => v * 0.5);
  const cornerNegY = useTransform(cornerSpread, (v) => -v * 0.5);
  const cornerOpacity = useTransform(
    smoothProgress,
    [0.16, 0.38, 0.66, 0.86],
    prefersReduced ? [0.8, 0.8, 0.8, 0.8] : [0, 0.9, 0.9, 0]
  );

  // Real-time GPU-light 3D blueprint perspective floor + eclipse arc + drifting Champagne Gold embers
  useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const embers: EmberParticle[] = Array.from({ length: EMBER_COUNT }, (_, i) => ({
      x: ((i * 73) % 200) / 100 - 1,
      y: ((i * 41) % 100) / 100,
      depth: 0.35 + ((i * 19) % 65) / 100,
      size: 0.9 + ((i * 13) % 22) / 10,
      speed: 0.018 + ((i * 17) % 30) / 1000,
      drift: (((i * 29) % 100) / 100 - 0.5) * 0.025,
      phase: i * 0.73,
      bright: i % 3 === 0,
    }));

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let inView = false;

    const resize = () => {
      const rect = section.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(320, Math.round(rect.width));
      height = Math.max(320, Math.round(rect.height));
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (nowMs: number) => {
      const t = prefersReduced ? 0 : nowMs * 0.001;
      const p = scrollProgressRef.current; // 0..1 as user scrolls past
      const centerGlow = Math.sin(Math.max(0, Math.min(1, p)) * Math.PI);

      // Theme-matched obsidian vs warm alabaster base
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = isDark ? '#070708' : '#f7f4ee';
      ctx.fillRect(0, 0, width, height);

      const horizonY = height * (0.58 + (0.5 - p) * 0.1);
      const centerX = width * 0.5;
      const maxDim = Math.max(width, height);

      // Atmospheric golden sunrise/eclipse dome hugging the horizon
      const domeR = maxDim * (0.48 + centerGlow * 0.22);
      const dome = ctx.createRadialGradient(centerX, horizonY, domeR * 0.02, centerX, horizonY, domeR);
      if (isDark) {
        dome.addColorStop(0, `rgba(245, 224, 172, ${(0.24 + centerGlow * 0.16).toFixed(3)})`);
        dome.addColorStop(0.28, `rgba(202, 162, 86, ${(0.16 + centerGlow * 0.1).toFixed(3)})`);
        dome.addColorStop(0.62, `rgba(92, 68, 28, ${(0.08 + centerGlow * 0.05).toFixed(3)})`);
        dome.addColorStop(1, 'rgba(7, 7, 8, 0)');
      } else {
        dome.addColorStop(0, `rgba(196, 152, 66, ${(0.2 + centerGlow * 0.12).toFixed(3)})`);
        dome.addColorStop(0.35, `rgba(228, 207, 160, ${(0.24 + centerGlow * 0.1).toFixed(3)})`);
        dome.addColorStop(0.72, 'rgba(247, 244, 238, 0.05)');
        dome.addColorStop(1, 'rgba(247, 244, 238, 0)');
      }
      ctx.fillStyle = dome;
      ctx.fillRect(0, 0, width, height);

      // 3D Vanishing-Point Blueprint Drafting Floor surging forward with scroll
      const floorBottom = height + 10;
      const floorH = floorBottom - horizonY;
      if (floorH > 20) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, horizonY, width, floorH);
        ctx.clip();

        // Radial vertical perspective meridians
        const spokes = 18;
        ctx.lineWidth = 1;
        for (let i = -spokes; i <= spokes; i++) {
          const norm = i / spokes;
          const bottomX = centerX + norm * width * 1.15;
          const fade = Math.max(0.08, 1 - Math.abs(norm) * 0.78);
          ctx.strokeStyle = isDark
            ? `rgba(228, 207, 160, ${(fade * (0.1 + centerGlow * 0.1)).toFixed(3)})`
            : `rgba(125, 95, 36, ${(fade * (0.12 + centerGlow * 0.08)).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(centerX, horizonY);
          ctx.lineTo(bottomX, floorBottom);
          ctx.stroke();
        }

        // Exponential depth cross-lines scrolling forward toward the viewer
        const scrollShift = (p * 3.8 + t * 0.18) % 1;
        const rows = 13;
        for (let r = 0; r < rows; r++) {
          const depthLin = (r + scrollShift) / rows;
          const z = Math.pow(depthLin, 2.25);
          const y = horizonY + z * floorH;
          const alpha = Math.sin(depthLin * Math.PI) * (isDark ? 0.24 : 0.2);
          ctx.strokeStyle = isDark
            ? `rgba(228, 207, 160, ${(alpha * (0.55 + centerGlow * 0.55)).toFixed(3)})`
            : `rgba(125, 95, 36, ${(alpha * (0.6 + centerGlow * 0.45)).toFixed(3)})`;
          ctx.lineWidth = 0.75 + z * 0.8;
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Upper faint architectural ceiling reflection grid for spatial symmetry
      const ceilH = horizonY;
      if (ceilH > 60) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, width, ceilH);
        ctx.clip();
        const spokesTop = 10;
        for (let i = -spokesTop; i <= spokesTop; i++) {
          const norm = i / spokesTop;
          const topX = centerX + norm * width * 0.95;
          const fade = Math.max(0.03, 1 - Math.abs(norm) * 0.85);
          ctx.strokeStyle = isDark
            ? `rgba(228, 207, 160, ${(fade * 0.045 * (0.5 + centerGlow * 0.5)).toFixed(3)})`
            : `rgba(125, 95, 36, ${(fade * 0.055 * (0.5 + centerGlow * 0.5)).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(centerX, horizonY);
          ctx.lineTo(topX, 0);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Razor molten Champagne Gold curved horizon eclipse rim
      const arcR = maxDim * 0.62;
      const arcCenterY = horizonY + arcR - height * 0.015;
      ctx.save();
      ctx.beginPath();
      ctx.arc(centerX, arcCenterY, arcR, Math.PI * 1.18, Math.PI * 1.82);
      ctx.strokeStyle = isDark
        ? `rgba(228, 207, 160, ${(0.18 + centerGlow * 0.34).toFixed(3)})`
        : `rgba(158, 122, 52, ${(0.22 + centerGlow * 0.28).toFixed(3)})`;
      ctx.lineWidth = 10 + centerGlow * 8;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(centerX, arcCenterY, arcR, Math.PI * 1.24, Math.PI * 1.76);
      ctx.strokeStyle = isDark
        ? `rgba(255, 248, 224, ${(0.5 + centerGlow * 0.45).toFixed(3)})`
        : `rgba(125, 95, 36, ${(0.42 + centerGlow * 0.4).toFixed(3)})`;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();

      // Parallax rising Champagne Gold ember dust motes
      for (let i = 0; i < embers.length; i++) {
        const e = embers[i];
        const yScroll = (e.y - t * e.speed - p * 0.32 * e.depth) % 1;
        const ny = yScroll < 0 ? yScroll + 1 : yScroll;
        const xSpread = e.x * (0.45 + e.depth * 0.52) + Math.sin(t * 0.8 + e.phase) * e.drift;
        const sx = centerX + xSpread * width * 0.56;
        const sy = ny * height;
        if (sx < -16 || sx > width + 16) continue;

        const verticalFade = Math.sin(ny * Math.PI);
        const alpha = Math.max(
          0,
          verticalFade * (0.28 + 0.52 * e.depth) * (0.55 + 0.45 * centerGlow)
        );
        if (alpha < 0.03) continue;

        const r = e.size * (0.65 + e.depth * 0.65);
        // Subtle outer soft bloom halo (fast radial gradient, zero shadowBlur)
        if (e.bright) {
          const halo = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 4.2);
          if (isDark) {
            halo.addColorStop(0, `rgba(255, 248, 224, ${(alpha * 0.85).toFixed(3)})`);
            halo.addColorStop(0.35, `rgba(228, 207, 160, ${(alpha * 0.38).toFixed(3)})`);
            halo.addColorStop(1, 'rgba(228, 207, 160, 0)');
          } else {
            halo.addColorStop(0, `rgba(158, 122, 52, ${(alpha * 0.55).toFixed(3)})`);
            halo.addColorStop(0.45, `rgba(196, 158, 78, ${(alpha * 0.22).toFixed(3)})`);
            halo.addColorStop(1, 'rgba(196, 158, 78, 0)');
          }
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(sx, sy, r * 4.2, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = isDark
          ? e.bright
            ? `rgba(255, 250, 232, ${alpha.toFixed(3)})`
            : `rgba(228, 207, 160, ${(alpha * 0.82).toFixed(3)})`
          : e.bright
            ? `rgba(125, 95, 36, ${(alpha * 0.85).toFixed(3)})`
            : `rgba(166, 128, 52, ${(alpha * 0.6).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (inView && !prefersReduced) {
        rafId = requestAnimationFrame(draw);
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? false;
        if (visible && !inView) {
          inView = true;
          rafId = requestAnimationFrame(draw);
        } else if (!visible && inView) {
          inView = false;
          cancelAnimationFrame(rafId);
        }
      },
      { threshold: 0.01 }
    );

    resize();
    io.observe(section);
    window.addEventListener('resize', resize);
    // Paint one crisp frame immediately
    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, [isDark, prefersReduced]);

  return (
    <section
      ref={sectionRef}
      aria-label="Design pattern architecture showcase"
      className="relative overflow-x-clip py-10 sm:py-14"
    >
      {/* Expanding chamfered monolith aperture — pure GPU clip-path, zero scroll lock */}
      <motion.div
        style={{ clipPath: apertureClip }}
        className="relative mx-auto flex min-h-[72vh] w-full items-center justify-center overflow-hidden border-y border-[rgba(var(--accent-rgb),0.26)] bg-[#f7f4ee] sm:min-h-[82vh] dark:border-[rgba(var(--accent-rgb),0.28)] dark:bg-[#070708]"
      >
        {/* Live 3D perspective drafting grid + eclipse rim + drifting gold embers */}
        <motion.canvas
          ref={canvasRef}
          aria-hidden="true"
          style={{ scale: backdropScale }}
          className="pointer-events-none absolute inset-0 h-full w-full will-change-transform"
        />

        {/* Soft top & bottom fade blending organically into surrounding sections */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[var(--surface-canvas)] to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[var(--surface-canvas)] to-transparent"
        />

        {/* Ultra-fine filmic grain */}
        <div aria-hidden="true" className="ev-grain pointer-events-none absolute inset-0 opacity-60" />

        {/* Counter-rotating orbital astrolabe blueprint rings */}
        <motion.div
          aria-hidden="true"
          style={{ scale: ringScale, opacity: ringOpacity }}
          className="pointer-events-none absolute inset-0 flex items-center justify-center will-change-transform"
        >
          {/* Outer compass meridian ring */}
          <motion.svg
            style={{ rotate: outerRingRotate }}
            viewBox="0 0 600 600"
            fill="none"
            className="h-[min(78vw,560px)] w-[min(78vw,560px)] will-change-transform"
          >
            <circle
              cx="300"
              cy="300"
              r="282"
              stroke="currentColor"
              strokeWidth="0.9"
              strokeOpacity="0.28"
              strokeDasharray="3 9"
              className="text-[var(--accent)]"
            />
            <circle
              cx="300"
              cy="300"
              r="254"
              stroke="currentColor"
              strokeWidth="1"
              strokeOpacity="0.2"
              className="text-[var(--accent)]"
            />
            {/* Cardinal brass ticks */}
            {Array.from({ length: 24 }, (_, i) => {
              const a = (i / 24) * Math.PI * 2;
              const isMajor = i % 6 === 0;
              const r1 = isMajor ? 242 : 248;
              const r2 = isMajor ? 264 : 258;
              return (
                <line
                  key={i}
                  x1={300 + Math.cos(a) * r1}
                  y1={300 + Math.sin(a) * r1}
                  x2={300 + Math.cos(a) * r2}
                  y2={300 + Math.sin(a) * r2}
                  stroke="currentColor"
                  strokeWidth={isMajor ? 1.6 : 0.9}
                  strokeOpacity={isMajor ? 0.72 : 0.28}
                  className="text-[var(--accent)]"
                />
              );
            })}
            {/* Orbital gold node pips */}
            <circle cx="300" cy="18" r="3.5" fill="currentColor" className="text-[var(--accent)]" />
            <circle cx="582" cy="300" r="2.5" fill="currentColor" fillOpacity="0.7" className="text-[var(--accent)]" />
            <circle cx="300" cy="582" r="3.5" fill="currentColor" className="text-[var(--accent)]" />
            <circle cx="18" cy="300" r="2.5" fill="currentColor" fillOpacity="0.7" className="text-[var(--accent)]" />
          </motion.svg>

          {/* Inner counter-rotating drafting ellipse */}
          <motion.svg
            style={{ rotate: innerRingRotate }}
            viewBox="0 0 420 420"
            fill="none"
            className="absolute h-[min(56vw,390px)] w-[min(56vw,390px)] will-change-transform"
          >
            <ellipse
              cx="210"
              cy="210"
              rx="196"
              ry="142"
              stroke="currentColor"
              strokeWidth="1"
              strokeOpacity="0.34"
              className="text-[var(--accent)]"
            />
            <circle
              cx="210"
              cy="210"
              r="116"
              stroke="currentColor"
              strokeWidth="0.9"
              strokeOpacity="0.22"
              strokeDasharray="14 8"
              className="text-[var(--accent)]"
            />
            <circle cx="406" cy="210" r="2.8" fill="currentColor" className="text-[var(--accent)]" />
            <circle cx="14" cy="210" r="2.8" fill="currentColor" className="text-[var(--accent)]" />
          </motion.svg>
        </motion.div>

        {/* Converging architectural corner coordinates (quiet monospace, zero pill clutter) */}
        {CORNER_CALLOUTS.map((c) => (
          <motion.div
            key={c.name}
            aria-hidden="true"
            style={{
              opacity: cornerOpacity,
              x: c.dirX > 0 ? cornerSpread : cornerNegX,
              y: c.dirY > 0 ? cornerPosY : cornerNegY,
            }}
            className={`pointer-events-none absolute z-10 hidden sm:block will-change-transform ${c.className}`}
          >
            <p className="font-mono text-[11px] font-medium tracking-[0.2em] uppercase text-[var(--accent)]">
              {c.label}
            </p>
            <p className="mt-0.5 font-mono text-[11px] tracking-[0.06em] text-[#6d665a] dark:text-[#9b9282]">
              {c.name}
            </p>
          </motion.div>
        ))}

        {/* Centerpiece kinetic monumental display typography */}
        <div className="relative z-10 mx-auto flex max-w-6xl flex-col items-center px-5 text-center sm:px-6">
          <motion.p
            style={{ y: centerCopyY, opacity: centerCopyOpacity }}
            className="mb-5 font-mono text-[11.5px] font-medium tracking-[0.26em] uppercase text-[var(--accent)] will-change-transform"
          >
            Architecture, illuminated
          </motion.p>

          <motion.div
            style={{ scale: headlineScale, opacity: headlineOpacity }}
            className="will-change-transform"
          >
            <motion.div
              style={{ x: topLineX }}
              className="font-display text-[clamp(2.5rem,7.8vw,6.2rem)] font-semibold leading-[0.94] tracking-[-0.048em] text-[#09090b] dark:text-white will-change-transform"
            >
              23 blueprints.
            </motion.div>
            <motion.div
              style={{ x: bottomLineX }}
              className="mt-1 bg-gradient-to-r from-[#7d5f24] via-[#c79d4b] to-[#7d5f24] bg-clip-text font-display text-[clamp(2.5rem,7.8vw,6.2rem)] font-semibold leading-[0.96] tracking-[-0.048em] text-transparent dark:from-[#b89352] dark:via-[#fff2cf] dark:to-[#c9a35d] will-change-transform"
            >
              One clear system.
            </motion.div>
          </motion.div>

          <motion.p
            style={{ y: centerCopyY, opacity: centerCopyOpacity }}
            className="mt-6 max-w-[44ch] text-[15px] leading-relaxed text-[#57524a] sm:text-[16px] dark:text-[#bfb7a8] will-change-transform"
          >
            Every tangle of code follows a shape that already has a name. Scroll deeper to inspect the toolkit.
          </motion.p>
        </div>

        {/* Bottom glowing molten Champagne Gold laser-horizon seam handing off to Inside PatternPilot */}
        <motion.div
          aria-hidden="true"
          style={{ scaleX: seamScaleX, opacity: seamOpacity }}
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-center bg-gradient-to-r from-transparent via-[var(--accent)] to-transparent shadow-[0_0_24px_2px_rgba(var(--accent-rgb),0.55)] will-change-transform"
        />
      </motion.div>
    </section>
  );
}

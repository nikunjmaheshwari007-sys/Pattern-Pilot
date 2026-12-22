import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTheme } from '../context/ThemeContext';
import { PREMIUM_EASE } from './MotionPrimitives';

const GRID_SIZE = 44;
const MIN_DURATION_MS = 1750;
const MAX_WAIT_MS = 3400;
const READY_HOLD_MS = 220;

interface WorkspaceLoaderProps {
  visible: boolean;
  authReady: boolean;
  onComplete: () => void;
}

const BRAND_LETTERS = 'PatternPilot'.split('');

function getStageLabel(progress: number): string {
  if (progress >= 100) return 'Workspace ready';
  if (progress >= 68) return 'Aligning pattern blueprints';
  if (progress >= 34) return 'Indexing 23 design patterns';
  return 'Preparing your workspace';
}

function BlueprintGridCanvas({ dark }: { dark: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const darkRef = useRef(dark);
  darkRef.current = dark;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    const startTime = performance.now();

    const resize = () => {
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const drawStatic = () => {
      ctx.clearRect(0, 0, width, height);
      const isDark = darkRef.current;
      const cx = width / 2;
      const cy = height / 2 - 24;
      const baseAlpha = isDark ? 0.055 : 0.06;
      const baseRgb = isDark ? '255, 255, 255' : '14, 16, 21';

      const startX = ((cx % GRID_SIZE) + GRID_SIZE) % GRID_SIZE;
      const startY = ((cy % GRID_SIZE) + GRID_SIZE) % GRID_SIZE;

      ctx.strokeStyle = `rgba(${baseRgb}, ${baseAlpha})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = startX; x <= width; x += GRID_SIZE) {
        const px = Math.round(x) + 0.5;
        ctx.moveTo(px, 0);
        ctx.lineTo(px, height);
      }
      for (let y = startY; y <= height; y += GRID_SIZE) {
        const py = Math.round(y) + 0.5;
        ctx.moveTo(0, py);
        ctx.lineTo(width, py);
      }
      ctx.stroke();
    };

    if (prefersReduced) {
      drawStatic();
      return () => window.removeEventListener('resize', resize);
    }

    const colorForAngle = (angle: number, isDark: boolean) => {
      const t = (Math.sin(angle * 2) + 1) * 0.5;
      if (t < 0.35) {
        return isDark ? '167, 139, 250' : '109, 40, 217'; // violet
      }
      if (t < 0.7) {
        return isDark ? '129, 140, 248' : '67, 56, 202'; // indigo
      }
      return isDark ? '96, 165, 250' : '29, 78, 216'; // blue
    };

    const drawFrame = (now: number) => {
      const elapsed = (now - startTime) / 1000;
      const isDark = darkRef.current;
      ctx.clearRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2 - 24;
      const maxDiag = Math.hypot(cx, cy) + 80;

      // Primary shockwave expands smoothly from center on boot; secondary pulse triggers on emblem lock (~0.75s)
      const wave1Radius = Math.max(0, (elapsed - 0.05) * maxDiag * 0.92);
      const wave1Width = 115;
      const wave2Radius = elapsed > 0.72 ? (elapsed - 0.72) * maxDiag * 0.85 : -1;
      const wave2Width = 85;

      // Snap grid lines mathematically around the center emblem
      const startX = ((cx % GRID_SIZE) + GRID_SIZE) % GRID_SIZE;
      const startY = ((cy % GRID_SIZE) + GRID_SIZE) % GRID_SIZE;

      const baseRgb = isDark ? '255, 255, 255' : '14, 16, 21';
      const baseAlpha = isDark ? 0.048 : 0.052;
      const drawProgress = Math.min(1, elapsed / 0.55);

      // Subtle vignette fade so outer edges feel architectural and deep
      const colCount = Math.ceil((width - startX) / GRID_SIZE) + 1;
      const rowCount = Math.ceil((height - startY) / GRID_SIZE) + 1;

      // Base architectural grid (line-only)
      ctx.strokeStyle = `rgba(${baseRgb}, ${baseAlpha * drawProgress})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < colCount; i++) {
        const px = Math.round(startX + i * GRID_SIZE) + 0.5;
        ctx.moveTo(px, 0);
        ctx.lineTo(px, height);
      }
      for (let j = 0; j < rowCount; j++) {
        const py = Math.round(startY + j * GRID_SIZE) + 0.5;
        ctx.moveTo(0, py);
        ctx.lineTo(width, py);
      }
      ctx.stroke();

      // Center precision axis guides (hairline crosshair through emblem center)
      const axisReach = Math.min(maxDiag, elapsed * 1400);
      const axisAlpha = isDark ? 0.14 : 0.13;
      const hGrad = ctx.createLinearGradient(cx - axisReach, cy, cx + axisReach, cy);
      hGrad.addColorStop(0, 'rgba(99, 102, 241, 0)');
      hGrad.addColorStop(0.5, `rgba(${isDark ? '139, 92, 246' : '91, 33, 182'}, ${axisAlpha})`);
      hGrad.addColorStop(1, 'rgba(59, 130, 246, 0)');
      ctx.strokeStyle = hGrad;
      ctx.beginPath();
      ctx.moveTo(cx - axisReach, Math.round(cy) + 0.5);
      ctx.lineTo(cx + axisReach, Math.round(cy) + 0.5);
      ctx.stroke();

      const vGrad = ctx.createLinearGradient(cx, cy - axisReach, cx, cy + axisReach);
      vGrad.addColorStop(0, 'rgba(99, 102, 241, 0)');
      vGrad.addColorStop(0.5, `rgba(${isDark ? '96, 165, 250' : '29, 78, 216'}, ${axisAlpha})`);
      vGrad.addColorStop(1, 'rgba(139, 92, 246, 0)');
      ctx.strokeStyle = vGrad;
      ctx.beginPath();
      ctx.moveTo(Math.round(cx) + 0.5, cy - axisReach);
      ctx.lineTo(Math.round(cx) + 0.5, cy + axisReach);
      ctx.stroke();

      // Helper to evaluate radial wave intensity on a grid point
      const waveEnergy = (dx: number, dy: number) => {
        const dist = Math.hypot(dx, dy);
        let energy = 0;

        if (wave1Radius > 0 && wave1Radius < maxDiag + wave1Width) {
          const d1 = Math.abs(dist - wave1Radius);
          if (d1 < wave1Width) {
            const p = 1 - d1 / wave1Width;
            energy = Math.max(energy, p * p);
          }
        }
        if (wave2Radius > 0 && wave2Radius < maxDiag + wave2Width) {
          const d2 = Math.abs(dist - wave2Radius);
          if (d2 < wave2Width) {
            const p = 1 - d2 / wave2Width;
            energy = Math.max(energy, p * p * 0.78);
          }
        }

        // Quiet breathing halo on the lines closest to the emblem
        if (dist < 175) {
          const breathe = 0.5 + 0.5 * Math.sin(elapsed * 3.1 - dist * 0.025);
          const core = (1 - dist / 175) * (0.38 + 0.24 * breathe);
          energy = Math.max(energy, core);
        }

        return Math.min(1, energy);
      };

      // Illuminated vertical & horizontal line segments (strictly line-only — zero fills)
      const peakAlpha = isDark ? 0.56 : 0.44;
      for (let i = 0; i < colCount; i++) {
        const x = startX + i * GRID_SIZE;
        const px = Math.round(x) + 0.5;
        const dx = x - cx;
        for (let j = 0; j < rowCount - 1; j++) {
          const y1 = startY + j * GRID_SIZE;
          const y2 = y1 + GRID_SIZE;
          const midY = (y1 + y2) * 0.5;
          const dy = midY - cy;
          const e = waveEnergy(dx, dy);
          if (e < 0.05) continue;
          const rgb = colorForAngle(Math.atan2(dy, dx), isDark);
          ctx.strokeStyle = `rgba(${rgb}, ${(e * peakAlpha).toFixed(3)})`;
          ctx.lineWidth = e > 0.65 ? 1.35 : 1;
          ctx.beginPath();
          ctx.moveTo(px, y1);
          ctx.lineTo(px, y2);
          ctx.stroke();
        }
      }

      for (let j = 0; j < rowCount; j++) {
        const y = startY + j * GRID_SIZE;
        const py = Math.round(y) + 0.5;
        const dy = y - cy;
        for (let i = 0; i < colCount - 1; i++) {
          const x1 = startX + i * GRID_SIZE;
          const x2 = x1 + GRID_SIZE;
          const midX = (x1 + x2) * 0.5;
          const dx = midX - cx;
          const e = waveEnergy(dx, dy);
          if (e < 0.05) continue;
          const rgb = colorForAngle(Math.atan2(dy, dx), isDark);
          ctx.strokeStyle = `rgba(${rgb}, ${(e * peakAlpha).toFixed(3)})`;
          ctx.lineWidth = e > 0.65 ? 1.35 : 1;
          ctx.beginPath();
          ctx.moveTo(x1, py);
          ctx.lineTo(x2, py);
          ctx.stroke();
        }
      }

      // Crisp intersection dots along the active wave rings
      for (let i = 0; i < colCount; i++) {
        const x = startX + i * GRID_SIZE;
        const dx = x - cx;
        for (let j = 0; j < rowCount; j++) {
          const y = startY + j * GRID_SIZE;
          const dy = y - cy;
          const e = waveEnergy(dx, dy);
          if (e < 0.16) continue;
          const rgb = colorForAngle(Math.atan2(dy, dx), isDark);
          const radius = 1.15 + e * 1.45;
          ctx.fillStyle = `rgba(${rgb}, ${(e * (isDark ? 0.92 : 0.72)).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(Math.round(x) + 0.5, Math.round(y) + 0.5, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 h-full w-full"
    />
  );
}

export function WorkspaceLoader({ visible, authReady, onComplete }: WorkspaceLoaderProps) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [progress, setProgress] = useState(0);
  const completedRef = useRef(false);
  const authReadyRef = useRef(authReady);
  authReadyRef.current = authReady;

  const ticks = useMemo(() => Array.from({ length: 24 }, (_, idx) => idx * 15), []);

  useEffect(() => {
    if (!visible) return;
    const start = performance.now();
    let rafId = 0;
    let holdTimer: number | undefined;

    const finish = () => {
      if (completedRef.current) return;
      completedRef.current = true;
      setProgress(100);
      holdTimer = window.setTimeout(() => {
        onComplete();
      }, READY_HOLD_MS);
    };

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / MIN_DURATION_MS);
      // Smooth architectural ease-out curve so progress sprints out briskly and lands gracefully
      const eased = 1 - Math.pow(1 - t, 3);

      const readyToComplete = authReadyRef.current || elapsed >= MAX_WAIT_MS;

      if (t < 1) {
        setProgress(Math.min(94, Math.round(eased * 94)));
        rafId = requestAnimationFrame(tick);
      } else if (!readyToComplete) {
        // Gentle creep while Firebase auth finishes resolving (capped by MAX_WAIT_MS)
        const extra = Math.min(4, Math.floor((elapsed - MIN_DURATION_MS) / 360));
        setProgress(Math.min(98, 94 + extra));
        rafId = requestAnimationFrame(tick);
      } else {
        finish();
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      if (holdTimer !== undefined) window.clearTimeout(holdTimer);
    };
  }, [visible, onComplete]);

  const stageLabel = getStageLabel(progress);
  const formattedProgress = String(progress).padStart(2, '0');

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="workspace-loader"
          role="status"
          aria-live="polite"
          aria-label="Loading PatternPilot workspace"
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            scale: 1.04,
            transition: { duration: 0.48, ease: PREMIUM_EASE },
          }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[var(--surface-canvas)] text-[var(--ink-primary)] select-none"
        >
          {/* Radial edge vignette to frame the central blueprint stage */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: isDark
                ? 'radial-gradient(circle at 50% 47%, rgba(124, 58, 237, 0.14) 0%, rgba(9, 10, 14, 0) 42%, rgba(9, 10, 14, 0.88) 100%)'
                : 'radial-gradient(circle at 50% 47%, rgba(109, 40, 217, 0.08) 0%, rgba(250, 250, 252, 0) 42%, rgba(250, 250, 252, 0.88) 100%)',
            }}
          />

          {/* Live expanding drafting-grid canvas (line-only illumination) */}
          <BlueprintGridCanvas dark={isDark} />

          {/* Corner architectural registration ticks */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-6 sm:inset-10"
          >
            <motion.span
              initial={{ opacity: 0, x: -12, y: -12 }}
              animate={{ opacity: 1, x: 0, y: 0 }}
              transition={{ duration: 0.55, delay: 0.1, ease: PREMIUM_EASE }}
              className="absolute top-0 left-0 h-5 w-5 border-t border-l border-violet-500/45 dark:border-violet-400/40"
            />
            <motion.span
              initial={{ opacity: 0, x: 12, y: -12 }}
              animate={{ opacity: 1, x: 0, y: 0 }}
              transition={{ duration: 0.55, delay: 0.1, ease: PREMIUM_EASE }}
              className="absolute top-0 right-0 h-5 w-5 border-t border-r border-blue-500/45 dark:border-blue-400/40"
            />
            <motion.span
              initial={{ opacity: 0, x: -12, y: 12 }}
              animate={{ opacity: 1, x: 0, y: 0 }}
              transition={{ duration: 0.55, delay: 0.1, ease: PREMIUM_EASE }}
              className="absolute bottom-0 left-0 h-5 w-5 border-b border-l border-indigo-500/45 dark:border-indigo-400/40"
            />
            <motion.span
              initial={{ opacity: 0, x: 12, y: 12 }}
              animate={{ opacity: 1, x: 0, y: 0 }}
              transition={{ duration: 0.55, delay: 0.1, ease: PREMIUM_EASE }}
              className="absolute bottom-0 right-0 h-5 w-5 border-b border-r border-violet-500/45 dark:border-violet-400/40"
            />
          </div>

          {/* Center Monumental Emblem + Wordmark + Progress Trace */}
          <div className="relative z-10 flex flex-col items-center px-6">
            {/* Orbital Blueprint Stage */}
            <div className="relative flex h-44 w-44 items-center justify-center sm:h-48 sm:w-48">
              {/* Outer pulse shockwave triggered when the + node snaps into place */}
              <motion.span
                aria-hidden="true"
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: [0.5, 1.55], opacity: [0, 0.55, 0] }}
                transition={{ duration: 1.05, delay: 0.68, ease: PREMIUM_EASE }}
                className="pointer-events-none absolute h-32 w-32 rounded-full border border-violet-500/70 dark:border-violet-400/70"
              />
              <motion.span
                aria-hidden="true"
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: [0.5, 1.9], opacity: [0, 0.3, 0] }}
                transition={{ duration: 1.25, delay: 0.78, ease: PREMIUM_EASE }}
                className="pointer-events-none absolute h-32 w-32 rounded-full border border-blue-500/50 dark:border-blue-400/50"
              />

              {/* Rotating compass degree ring */}
              <motion.svg
                aria-hidden="true"
                viewBox="0 0 200 200"
                className="absolute inset-0 h-full w-full"
                initial={{ opacity: 0, scale: 0.85, rotate: -35 }}
                animate={{ opacity: 1, scale: 1, rotate: 360 }}
                transition={{
                  opacity: { duration: 0.45, ease: PREMIUM_EASE },
                  scale: { duration: 0.65, ease: PREMIUM_EASE },
                  rotate: { duration: 22, repeat: Infinity, ease: 'linear' },
                }}
              >
                <defs>
                  <linearGradient id="pp-loader-arc" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#8b5cf6" />
                    <stop offset="50%" stopColor="#6366f1" />
                    <stop offset="100%" stopColor="#3b82f6" />
                  </linearGradient>
                </defs>

                {/* Faint outer reference circle */}
                <circle
                  cx="100"
                  cy="100"
                  r="86"
                  fill="none"
                  stroke={isDark ? 'rgba(255,255,255,0.09)' : 'rgba(14,16,21,0.1)'}
                  strokeWidth="1"
                />

                {/* 24 precision architectural compass ticks */}
                {ticks.map((deg, idx) => (
                  <line
                    key={deg}
                    x1="100"
                    y1={idx % 6 === 0 ? '8' : '11'}
                    x2="100"
                    y2="16"
                    transform={`rotate(${deg} 100 100)`}
                    stroke={
                      idx % 6 === 0
                        ? isDark
                          ? 'rgba(167,139,250,0.72)'
                          : 'rgba(109,40,217,0.6)'
                        : isDark
                          ? 'rgba(255,255,255,0.16)'
                          : 'rgba(14,16,21,0.16)'
                    }
                    strokeWidth={idx % 6 === 0 ? '1.5' : '1'}
                    strokeLinecap="round"
                  />
                ))}

                {/* Luminous sweeping arc */}
                <circle
                  cx="100"
                  cy="100"
                  r="76"
                  fill="none"
                  stroke="url(#pp-loader-arc)"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeDasharray="130 350"
                />
              </motion.svg>

              {/* Counter-rotating dashed orbit with the 3 GoF family satellite dots */}
              <motion.svg
                aria-hidden="true"
                viewBox="0 0 200 200"
                className="absolute inset-0 h-full w-full"
                initial={{ opacity: 0, rotate: 20 }}
                animate={{ opacity: 1, rotate: -340 }}
                transition={{
                  opacity: { duration: 0.4, delay: 0.12 },
                  rotate: { duration: 14, repeat: Infinity, ease: 'linear' },
                }}
              >
                <circle
                  cx="100"
                  cy="100"
                  r="64"
                  fill="none"
                  stroke={isDark ? 'rgba(129,140,248,0.22)' : 'rgba(67,56,202,0.2)'}
                  strokeWidth="1"
                  strokeDasharray="3 6"
                />
                {/* Creational (violet) */}
                <circle cx="100" cy="36" r="3.4" fill={isDark ? '#a78bfa' : '#7c3aed'} />
                {/* Structural (blue) */}
                <circle cx="155.4" cy="132" r="3.4" fill={isDark ? '#60a5fa' : '#2563eb'} />
                {/* Behavioral (amber/orange) */}
                <circle cx="44.6" cy="132" r="3.4" fill={isDark ? '#fb923c' : '#ea580c'} />
              </motion.svg>

              {/* Central Assembling PatternPilot Brand Mark */}
              <motion.div
                initial={{ scale: 0.72, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.55, delay: 0.08, ease: PREMIUM_EASE }}
                className="relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-[22px] border border-violet-500/35 bg-[var(--surface-elevated)] shadow-[0_18px_60px_-14px_rgba(124,58,237,0.55)] dark:border-white/15 dark:bg-[#11131a]"
              >
                {/* Luminous gradient wash fills in as the 4 quadrants lock */}
                <motion.div
                  aria-hidden="true"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.55, delay: 0.62, ease: PREMIUM_EASE }}
                  className="absolute inset-0 bg-gradient-to-br from-violet-600 via-indigo-600 to-blue-600"
                />

                {/* Diagonal specular sheen sweep after assembly */}
                <motion.div
                  aria-hidden="true"
                  initial={{ x: '-140%' }}
                  animate={{ x: '220%' }}
                  transition={{ duration: 0.85, delay: 0.82, ease: PREMIUM_EASE }}
                  className="pointer-events-none absolute inset-y-0 -left-4 w-10 rotate-[22deg] bg-white/35 blur-[2px]"
                />

                {/* Animated 4-quadrant vector blueprint logo — draws in GoF family colors then ignites to white */}
                <svg
                  width="50"
                  height="50"
                  viewBox="0 0 24 24"
                  fill="none"
                  className="relative z-10"
                  aria-hidden="true"
                >
                  {/* Top-left: Creational (violet → white) */}
                  <motion.rect
                    x="3"
                    y="3"
                    width="7"
                    height="7"
                    rx="1.6"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0, opacity: 0, scale: 0.7, stroke: isDark ? '#c4b5fd' : '#7c3aed' }}
                    animate={{ pathLength: 1, opacity: 1, scale: 1, stroke: '#ffffff' }}
                    transition={{
                      pathLength: { duration: 0.42, delay: 0.14, ease: PREMIUM_EASE },
                      opacity: { duration: 0.25, delay: 0.14 },
                      scale: { duration: 0.45, delay: 0.14, ease: PREMIUM_EASE },
                      stroke: { duration: 0.3, delay: 0.62, ease: PREMIUM_EASE },
                    }}
                    style={{ transformOrigin: '6.5px 6.5px' }}
                  />
                  {/* Top-right: Structural (blue → white) */}
                  <motion.rect
                    x="14"
                    y="3"
                    width="7"
                    height="7"
                    rx="1.6"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0, opacity: 0, scale: 0.7, stroke: isDark ? '#93c5fd' : '#2563eb' }}
                    animate={{ pathLength: 1, opacity: 1, scale: 1, stroke: '#ffffff' }}
                    transition={{
                      pathLength: { duration: 0.42, delay: 0.28, ease: PREMIUM_EASE },
                      opacity: { duration: 0.25, delay: 0.28 },
                      scale: { duration: 0.45, delay: 0.28, ease: PREMIUM_EASE },
                      stroke: { duration: 0.3, delay: 0.62, ease: PREMIUM_EASE },
                    }}
                    style={{ transformOrigin: '17.5px 6.5px' }}
                  />
                  {/* Bottom-left: Behavioral (amber → white) */}
                  <motion.rect
                    x="3"
                    y="14"
                    width="7"
                    height="7"
                    rx="1.6"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0, opacity: 0, scale: 0.7, stroke: isDark ? '#fdba74' : '#ea580c' }}
                    animate={{ pathLength: 1, opacity: 1, scale: 1, stroke: '#ffffff' }}
                    transition={{
                      pathLength: { duration: 0.42, delay: 0.42, ease: PREMIUM_EASE },
                      opacity: { duration: 0.25, delay: 0.42 },
                      scale: { duration: 0.45, delay: 0.42, ease: PREMIUM_EASE },
                      stroke: { duration: 0.3, delay: 0.62, ease: PREMIUM_EASE },
                    }}
                    style={{ transformOrigin: '6.5px 17.5px' }}
                  />
                  {/* Bottom-right: Connector cross snaps in with rotation */}
                  <motion.g
                    initial={{ opacity: 0, scale: 0.35, rotate: -90 }}
                    animate={{ opacity: 1, scale: 1, rotate: 0 }}
                    transition={{
                      type: 'spring',
                      stiffness: 360,
                      damping: 20,
                      delay: 0.56,
                    }}
                    style={{ transformOrigin: '17.5px 17.5px' }}
                  >
                    <motion.path
                      d="M14 17.5h7"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      initial={{ stroke: isDark ? '#a5b4fc' : '#4f46e5' }}
                      animate={{ stroke: '#ffffff' }}
                      transition={{ duration: 0.28, delay: 0.66 }}
                    />
                    <motion.path
                      d="M17.5 14v7"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      initial={{ stroke: isDark ? '#a5b4fc' : '#4f46e5' }}
                      animate={{ stroke: '#ffffff' }}
                      transition={{ duration: 0.28, delay: 0.66 }}
                    />
                  </motion.g>
                </svg>
              </motion.div>
            </div>

            {/* Letter-by-letter masked display wordmark */}
            <div className="mt-7 overflow-hidden">
              <div className="font-display flex items-baseline justify-center text-3xl font-bold tracking-tight sm:text-[2.25rem]">
                {BRAND_LETTERS.map((letter, index) => (
                  <motion.span
                    key={`${letter}-${index}`}
                    initial={{ y: '110%', opacity: 0 }}
                    animate={{ y: '0%', opacity: 1 }}
                    transition={{
                      duration: 0.52,
                      delay: 0.24 + index * 0.032,
                      ease: PREMIUM_EASE,
                    }}
                    className={
                      index >= 7
                        ? 'inline-block bg-gradient-to-r from-violet-500 via-indigo-400 to-blue-500 bg-clip-text text-transparent'
                        : 'inline-block text-slate-900 dark:text-white'
                    }
                  >
                    {letter}
                  </motion.span>
                ))}
              </div>
            </div>

            {/* Razor-thin architectural progress track */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.45, ease: PREMIUM_EASE }}
              className="mt-6 w-60 sm:w-72"
            >
              <div className="relative h-[2px] w-full overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
                <motion.div
                  className="h-full origin-left rounded-full bg-gradient-to-r from-violet-600 via-indigo-500 to-blue-500"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: progress / 100 }}
                  transition={{ duration: 0.16, ease: 'easeOut' }}
                />
                {/* Crisp glowing leading spark driven by compositor transform */}
                <motion.div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  initial={{ x: '-100%' }}
                  animate={{ x: `${progress - 100}%` }}
                  transition={{ duration: 0.16, ease: 'easeOut' }}
                >
                  <span className="absolute top-1/2 right-0 h-2 w-10 -translate-y-1/2 rounded-full bg-gradient-to-r from-transparent to-blue-300 opacity-90 blur-[2px]" />
                </motion.div>
              </div>

              {/* Clean unboxed stage label + tabular percentage */}
              <div className="mt-3.5 flex items-center justify-between text-xs tracking-wide">
                <AnimatePresence mode="wait">
                  <motion.span
                    key={stageLabel}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2, ease: PREMIUM_EASE }}
                    className="text-slate-600 dark:text-slate-400"
                  >
                    {stageLabel}
                  </motion.span>
                </AnimatePresence>
                <span className="font-mono font-medium tabular-nums text-slate-900 dark:text-slate-200">
                  {formattedProgress}%
                </span>
              </div>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

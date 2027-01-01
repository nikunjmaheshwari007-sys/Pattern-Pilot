import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTheme } from '../context/ThemeContext';
import { PREMIUM_EASE } from './MotionPrimitives';

const GRID_SIZE = 44;
const MIN_DURATION_MS = 1150;
const MAX_WAIT_MS = 3000;
const BURN_DURATION_MS = 1050;

interface WorkspaceLoaderProps {
  visible: boolean;
  authReady: boolean;
  onComplete: () => void;
}

function getStageLabel(progress: number): string {
  if (progress >= 100) return 'Workspace ready';
  if (progress >= 68) return 'Aligning blueprints';
  if (progress >= 34) return 'Indexing 23 patterns';
  return 'Initializing workspace';
}

const VERTEX_SHADER = `
  attribute vec2 a_pos;
  varying vec2 v_uv;
  void main() {
    v_uv = a_pos * 0.5 + 0.5;
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision mediump float;
  varying vec2 v_uv;
  uniform float u_progress;
  uniform float u_aspect;
  uniform float u_dark;
  uniform float u_time;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.52;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = rot * p * 2.05 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 centered = (v_uv - 0.5) * vec2(u_aspect, 1.0);
    float dist = length(centered) / max(0.85, length(vec2(u_aspect * 0.5, 0.5)));

    vec2 q = centered * 2.6 + vec2(u_time * 0.06, -u_time * 0.04);
    float n1 = fbm(q);
    float n2 = fbm(q * 2.1 + vec2(n1 * 1.4));
    float field = dist * 0.78 + n2 * 0.42 - 0.14;

    float front = u_progress * 1.38 - 0.12;
    float alpha = smoothstep(front - 0.025, front + 0.055, field);

    vec3 darkBg = mix(vec3(0.035, 0.031, 0.025), vec3(0.016, 0.015, 0.013), clamp(dist * 1.15, 0.0, 1.0));
    vec3 lightBg = mix(vec3(0.99, 0.985, 0.97), vec3(0.95, 0.935, 0.90), clamp(dist * 1.15, 0.0, 1.0));
    vec3 baseCol = mix(lightBg, darkBg, u_dark);

    float halo = exp(-dist * dist * 4.8) * (1.0 - smoothstep(0.0, 0.45, u_progress));
    vec3 haloCol = mix(vec3(0.62, 0.47, 0.21), vec3(0.89, 0.81, 0.63), u_dark);
    baseCol += haloCol * halo * mix(0.08, 0.2, u_dark);

    float charBand = 1.0 - smoothstep(0.0, 0.14, abs(field - front));
    float edgeMask = 1.0 - smoothstep(0.0, 0.105, abs(field - front));
    float innerEmber = 1.0 - smoothstep(0.0, 0.032, abs(field - front));
    float burnActive = smoothstep(0.0, 0.05, u_progress) * (1.0 - smoothstep(0.92, 1.0, u_progress));

    // Molten Champagne Gold & burnished bronze burning edge
    vec3 emberChar = mix(vec3(0.32, 0.21, 0.07), vec3(0.54, 0.36, 0.12), u_dark);
    vec3 emberOuter = mix(vec3(0.62, 0.45, 0.16), vec3(0.76, 0.56, 0.24), u_dark);
    vec3 emberGold = mix(vec3(0.84, 0.69, 0.38), vec3(0.95, 0.84, 0.56), u_dark);
    vec3 emberCore = mix(vec3(0.45, 0.30, 0.08), vec3(1.0, 0.95, 0.78), u_dark);

    vec3 glow =
      emberChar * charBand * 0.45 +
      emberOuter * edgeMask * 0.88 +
      emberGold * pow(edgeMask, 2.0) * 1.1 +
      emberCore * innerEmber * 1.35;
    vec3 finalCol = mix(baseCol, baseCol + glow, burnActive);

    float finalAlpha = clamp(alpha + edgeMask * burnActive * 0.78, 0.0, 1.0);
    gl_FragColor = vec4(finalCol, finalAlpha);
  }
`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function DraftingGridCanvas({ dark }: { dark: boolean }) {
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

    const drawGrid = (elapsed: number) => {
      const isDark = darkRef.current;
      ctx.clearRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2 - 20;
      const maxDiag = Math.hypot(cx, cy) + 80;
      const startX = ((cx % GRID_SIZE) + GRID_SIZE) % GRID_SIZE;
      const startY = ((cy % GRID_SIZE) + GRID_SIZE) % GRID_SIZE;

      const baseRgb = isDark ? '228, 207, 160' : '125, 95, 36';
      const baseAlpha = isDark ? 0.05 : 0.055;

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

      if (prefersReduced) return;

      const waveRadius = Math.max(0, (elapsed - 0.05) * maxDiag * 0.85);
      const waveWidth = 115;
      const irisRgb = isDark ? '228, 207, 160' : '125, 95, 36';

      for (let x = startX; x <= width; x += GRID_SIZE) {
        const dx = x - cx;
        for (let y = startY; y <= height; y += GRID_SIZE) {
          const dy = y - cy;
          const dist = Math.hypot(dx, dy);
          const delta = Math.abs(dist - waveRadius);
          if (delta >= waveWidth) continue;
          const p = 1 - delta / waveWidth;
          const energy = p * p;
          ctx.fillStyle = `rgba(${irisRgb}, ${(energy * 0.82).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(Math.round(x) + 0.5, Math.round(y) + 0.5, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    if (prefersReduced) {
      drawGrid(0);
      return () => window.removeEventListener('resize', resize);
    }

    const tick = (now: number) => {
      drawGrid((now - startTime) / 1000);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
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
  const [burning, setBurning] = useState(false);
  const [fallbackFade, setFallbackFade] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const burnStartedRef = useRef(false);
  const completedRef = useRef(false);
  const authReadyRef = useRef(authReady);
  const isDarkRef = useRef(isDark);
  const onCompleteRef = useRef(onComplete);
  const burnProgressRef = useRef(0);

  authReadyRef.current = authReady;
  isDarkRef.current = isDark;
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!visible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false });
    if (!gl) {
      setFallbackFade(true);
      return;
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) {
      setFallbackFade(true);
      return;
    }

    const prog = gl.createProgram();
    if (!prog) {
      setFallbackFade(true);
      return;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      setFallbackFade(true);
      return;
    }
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
    const posLoc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uProgress = gl.getUniformLocation(prog, 'u_progress');
    const uAspect = gl.getUniformLocation(prog, 'u_aspect');
    const uDark = gl.getUniformLocation(prog, 'u_dark');
    const uTime = gl.getUniformLocation(prog, 'u_time');

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.round(window.innerWidth * dpr));
      canvas.height = Math.max(1, Math.round(window.innerHeight * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    const t0 = performance.now();
    const render = (now: number) => {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(uProgress, burnProgressRef.current);
      gl.uniform1f(uAspect, canvas.width / Math.max(1, canvas.height));
      gl.uniform1f(uDark, isDarkRef.current ? 1.0 : 0.0);
      gl.uniform1f(uTime, (now - t0) * 0.001);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const start = performance.now();
    let rafId = 0;
    let burnStart = 0;

    const finish = () => {
      if (completedRef.current) return;
      completedRef.current = true;
      onCompleteRef.current();
    };

    const tickBurn = (now: number) => {
      const elapsed = now - burnStart;
      const raw = Math.min(1, elapsed / (prefersReduced ? 180 : BURN_DURATION_MS));
      const eased = raw < 0.5 ? 2.4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;
      burnProgressRef.current = Math.max(0, Math.min(1, eased));

      if (raw < 1) {
        rafId = requestAnimationFrame(tickBurn);
      } else {
        finish();
      }
    };

    const startBurn = () => {
      if (burnStartedRef.current) return;
      burnStartedRef.current = true;
      setProgress(100);
      setBurning(true);
      burnStart = performance.now();
      rafId = requestAnimationFrame(tickBurn);
    };

    const tickLoad = (now: number) => {
      const elapsed = now - start;
      const dur = prefersReduced ? 350 : MIN_DURATION_MS;
      const t = Math.min(1, elapsed / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      const readyToComplete = authReadyRef.current || elapsed >= MAX_WAIT_MS;

      if (t < 1) {
        setProgress(Math.min(94, Math.round(eased * 94)));
        rafId = requestAnimationFrame(tickLoad);
      } else if (!readyToComplete) {
        const extra = Math.min(4, Math.floor((elapsed - dur) / 360));
        setProgress(Math.min(98, 94 + extra));
        rafId = requestAnimationFrame(tickLoad);
      } else {
        startBurn();
      }
    };

    rafId = requestAnimationFrame(tickLoad);
    return () => cancelAnimationFrame(rafId);
  }, [visible]);

  if (!visible) return null;

  const stageLabel = getStageLabel(progress);
  const formattedProgress = String(progress).padStart(2, '0');

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading PatternPilot workspace"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden text-[#09090b] select-none dark:text-white ${
        burning ? 'pointer-events-none' : ''
      }`}
    >
      {/* WebGL FBM dissolve-burn curtain revealing the site underneath */}
      {!fallbackFade ? (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        />
      ) : (
        <motion.div
          aria-hidden="true"
          animate={{ opacity: burning ? 0 : 1 }}
          transition={{ duration: 0.65, ease: PREMIUM_EASE }}
          className="absolute inset-0 bg-[#fafafa] dark:bg-[#050506]"
        />
      )}

      {/* Drafting grid, bottom obsidian glow, corner ticks, and emblem fading as burn opens */}
      <motion.div
        animate={burning ? { opacity: 0, scale: 1.04 } : { opacity: 1, scale: 1 }}
        transition={{ duration: 0.34, ease: PREMIUM_EASE }}
        className="pointer-events-none absolute inset-0"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[48%] opacity-75 dark:opacity-100"
          style={{
            background: isDark
              ? 'radial-gradient(ellipse 68% 92% at 50% 108%, rgba(228, 207, 160, 0.24) 0%, rgba(184, 147, 82, 0.09) 46%, transparent 78%)'
              : 'radial-gradient(ellipse 68% 92% at 50% 108%, rgba(125, 95, 36, 0.14) 0%, rgba(158, 122, 52, 0.04) 50%, transparent 78%)',
          }}
        />

        <DraftingGridCanvas dark={isDark} />

        <div aria-hidden="true" className="pointer-events-none absolute inset-6 sm:inset-10">
          <span className="absolute left-0 top-0 h-4 w-4 border-l border-t border-[rgba(var(--accent-rgb),0.45)]" />
          <span className="absolute right-0 top-0 h-4 w-4 border-r border-t border-[rgba(var(--accent-rgb),0.45)]" />
          <span className="absolute bottom-0 left-0 h-4 w-4 border-b border-l border-[rgba(var(--accent-rgb),0.45)]" />
          <span className="absolute bottom-0 right-0 h-4 w-4 border-b border-r border-[rgba(var(--accent-rgb),0.45)]" />
        </div>
      </motion.div>

      <motion.div
        animate={
          burning
            ? { opacity: 0, scale: 1.06, filter: 'blur(6px)' }
            : { opacity: 1, scale: 1, filter: 'blur(0px)' }
        }
        transition={{ duration: 0.36, ease: PREMIUM_EASE }}
        className="relative z-10 flex flex-col items-center px-6"
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.42, ease: PREMIUM_EASE }}
          className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--accent)] text-[var(--accent-ink)] shadow-[0_0_42px_rgba(var(--accent-rgb),0.36),inset_0_1px_0_rgba(255,255,255,0.55)]"
        >
          <svg
            width="26"
            height="26"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="3" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="3" width="7" height="7" rx="1.5" />
            <rect x="3" y="14" width="7" height="7" rx="1.5" />
            <path d="M14 17.5h7" />
            <path d="M17.5 14v7" />
          </svg>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, delay: 0.1, ease: PREMIUM_EASE }}
          className="mt-5 font-display text-2xl font-semibold tracking-[-0.04em] text-[#09090b] dark:text-white"
        >
          PatternPilot
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.18, ease: PREMIUM_EASE }}
          className="mt-6 w-56 sm:w-64"
        >
          <div className="relative h-[2px] w-full overflow-hidden rounded-full bg-[rgba(var(--accent-rgb),0.16)]">
            <motion.div
              className="h-full origin-left bg-gradient-to-r from-[var(--accent-deep)] via-[var(--accent)] to-[#f7e7c2] shadow-[0_0_12px_rgba(var(--accent-rgb),0.6)]"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: progress / 100 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
            />
          </div>

          <div className="mt-3 flex items-center justify-between font-mono text-[11px] tracking-tight">
            <AnimatePresence mode="wait">
              <motion.span
                key={stageLabel}
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -3 }}
                transition={{ duration: 0.18, ease: PREMIUM_EASE }}
                className="text-[#52525b] dark:text-[#b5a992]"
              >
                {stageLabel}
              </motion.span>
            </AnimatePresence>
            <span className="tabular-nums text-[var(--accent)] font-medium">
              {formattedProgress}%
            </span>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}

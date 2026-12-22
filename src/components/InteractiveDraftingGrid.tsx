import { useEffect, useRef, type RefObject } from 'react';
import { useTheme } from '../context/ThemeContext';

const GRID_SIZE = 44; // Matches .bg-drafting-grid background-size in index.css
const LIGHT_RADIUS = 250;
const CELL_DECAY_PER_SEC = 1.05;
const MAX_PULSES = 5;

interface TrailCell {
  col: number;
  row: number;
  energy: number;
  hue: 'violet' | 'blue' | 'indigo';
}

interface GridPulse {
  axis: 'h' | 'v';
  index: number; // grid row (for h) or col (for v)
  pos: number; // px along axis
  dir: 1 | -1;
  speed: number; // px/sec
  length: number;
  life: number; // 0..1 remaining
  color: 'violet' | 'blue';
}

interface InteractiveDraftingGridProps {
  containerRef: RefObject<HTMLElement | null>;
}

export function InteractiveDraftingGrid({ containerRef }: InteractiveDraftingGridProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { theme } = useTheme();
  const themeRef = useRef(theme);
  themeRef.current = theme;

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let lastTime = performance.now();

    // Cursor state (smoothly lerped)
    let pointerActive = false;
    let targetX = 0;
    let targetY = 0;
    let smoothX = 0;
    let smoothY = 0;
    let presence = 0; // 0..1 fade in/out
    let lastCellKey = '';
    let lastPulseSpawn = 0;

    const cells = new Map<string, TrailCell>();
    const pulses: GridPulse[] = [];
    const hueCycle: Array<'violet' | 'indigo' | 'blue'> = ['violet', 'indigo', 'blue'];
    let hueStep = 0;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const spawnPulse = (nearX?: number, nearY?: number) => {
      if (pulses.length >= MAX_PULSES) return;
      const cols = Math.max(1, Math.floor(width / GRID_SIZE));
      const rows = Math.max(1, Math.floor(height / GRID_SIZE));
      const axis: 'h' | 'v' = Math.random() > 0.45 ? 'h' : 'v';

      let index: number;
      if (nearX !== undefined && nearY !== undefined) {
        const base = axis === 'h' ? Math.round(nearY / GRID_SIZE) : Math.round(nearX / GRID_SIZE);
        const offset = Math.floor(Math.random() * 5) - 2;
        index = Math.max(1, Math.min((axis === 'h' ? rows : cols) - 1, base + offset));
      } else {
        index = 1 + Math.floor(Math.random() * Math.max(1, (axis === 'h' ? rows : cols) - 1));
      }

      const dir: 1 | -1 = Math.random() > 0.5 ? 1 : -1;
      const pos =
        nearX !== undefined && nearY !== undefined
          ? axis === 'h'
            ? nearX
            : nearY
          : dir === 1
          ? -80
          : (axis === 'h' ? width : height) + 80;

      pulses.push({
        axis,
        index,
        pos,
        dir,
        speed: 170 + Math.random() * 140,
        length: 84 + Math.random() * 64,
        life: 1,
        color: Math.random() > 0.45 ? 'violet' : 'blue',
      });
    };

    // Initial gentle ambient pulse so the grid immediately feels alive
    spawnPulse();

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (!pointerActive) {
        smoothX = x;
        smoothY = y;
      }
      targetX = x;
      targetY = y;
      pointerActive = true;

      const col = Math.floor(x / GRID_SIZE);
      const row = Math.floor(y / GRID_SIZE);
      const key = `${col}:${row}`;
      if (key !== lastCellKey) {
        lastCellKey = key;
        const hue = hueCycle[hueStep % hueCycle.length];
        hueStep += 1;
        cells.set(key, { col, row, energy: 1, hue });

        // Softly touch adjacent neighbor along travel path for lush liquid trail
        const now = performance.now();
        if (now - lastPulseSpawn > 650 && Math.random() > 0.42) {
          lastPulseSpawn = now;
          spawnPulse(x, y);
        }
      }
    };

    const onPointerLeave = () => {
      pointerActive = false;
      lastCellKey = '';
    };

    container.addEventListener('pointermove', onPointerMove, { passive: true });
    container.addEventListener('pointerleave', onPointerLeave, { passive: true });

    const colorRgb = (hue: 'violet' | 'indigo' | 'blue', isDark: boolean) => {
      if (hue === 'violet') return isDark ? '167, 139, 250' : '124, 58, 237';
      if (hue === 'indigo') return isDark ? '129, 140, 248' : '99, 102, 241';
      return isDark ? '96, 165, 250' : '37, 99, 235';
    };

    let ambientTimer = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const isDark = themeRef.current === 'dark';

      // Smooth cursor interpolation
      const lerp = 1 - Math.exp(-dt * 12);
      smoothX += (targetX - smoothX) * lerp;
      smoothY += (targetY - smoothY) * lerp;

      const presenceTarget = pointerActive ? 1 : 0;
      presence += (presenceTarget - presence) * (1 - Math.exp(-dt * (pointerActive ? 8 : 3.5)));

      ambientTimer += dt;
      if (ambientTimer > 2.6) {
        ambientTimer = 0;
        spawnPulse();
      }

      ctx.clearRect(0, 0, width, height);

      // 1. Softly illuminated fading grid cells under cursor path
      for (const [key, cell] of cells) {
        cell.energy -= dt * CELL_DECAY_PER_SEC;
        if (cell.energy <= 0.01) {
          cells.delete(key);
          continue;
        }
        const eased = cell.energy * cell.energy;
        const rgb = colorRgb(cell.hue, isDark);
        const cx = cell.col * GRID_SIZE;
        const cy = cell.row * GRID_SIZE;

        ctx.fillStyle = `rgba(${rgb}, ${(isDark ? 0.14 : 0.085) * eased})`;
        ctx.fillRect(cx + 1, cy + 1, GRID_SIZE - 2, GRID_SIZE - 2);

        ctx.strokeStyle = `rgba(${rgb}, ${(isDark ? 0.34 : 0.22) * eased})`;
        ctx.lineWidth = 1;
        ctx.strokeRect(cx + 0.5, cy + 0.5, GRID_SIZE, GRID_SIZE);
      }

      // 2. Cursor-lit gradient grid lines + intersection vertices
      if (presence > 0.01) {
        const minCol = Math.max(0, Math.floor((smoothX - LIGHT_RADIUS) / GRID_SIZE));
        const maxCol = Math.min(Math.ceil(width / GRID_SIZE), Math.ceil((smoothX + LIGHT_RADIUS) / GRID_SIZE));
        const minRow = Math.max(0, Math.floor((smoothY - LIGHT_RADIUS) / GRID_SIZE));
        const maxRow = Math.min(Math.ceil(height / GRID_SIZE), Math.ceil((smoothY + LIGHT_RADIUS) / GRID_SIZE));

        // Ambient soft glow wash behind the lit lines
        const wash = ctx.createRadialGradient(smoothX, smoothY, 0, smoothX, smoothY, LIGHT_RADIUS);
        if (isDark) {
          wash.addColorStop(0, `rgba(124, 58, 237, ${0.14 * presence})`);
          wash.addColorStop(0.45, `rgba(59, 130, 246, ${0.06 * presence})`);
          wash.addColorStop(1, 'rgba(59, 130, 246, 0)');
        } else {
          wash.addColorStop(0, `rgba(124, 58, 237, ${0.075 * presence})`);
          wash.addColorStop(0.48, `rgba(37, 99, 235, ${0.03 * presence})`);
          wash.addColorStop(1, 'rgba(37, 99, 235, 0)');
        }
        ctx.fillStyle = wash;
        ctx.fillRect(
          smoothX - LIGHT_RADIUS,
          smoothY - LIGHT_RADIUS,
          LIGHT_RADIUS * 2,
          LIGHT_RADIUS * 2
        );

        // Save clipping circle so lines cleanly glow ONLY near the pointer
        ctx.save();
        ctx.beginPath();
        ctx.arc(smoothX, smoothY, LIGHT_RADIUS, 0, Math.PI * 2);
        ctx.clip();

        // Radial gradient stroke for crisp violet→blue lines running around pointer
        const lineGrad = ctx.createRadialGradient(
          smoothX,
          smoothY,
          8,
          smoothX,
          smoothY,
          LIGHT_RADIUS
        );
        if (isDark) {
          lineGrad.addColorStop(0, `rgba(167, 139, 250, ${0.72 * presence})`);
          lineGrad.addColorStop(0.38, `rgba(99, 102, 241, ${0.42 * presence})`);
          lineGrad.addColorStop(0.72, `rgba(56, 189, 248, ${0.18 * presence})`);
          lineGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        } else {
          lineGrad.addColorStop(0, `rgba(124, 58, 237, ${0.42 * presence})`);
          lineGrad.addColorStop(0.4, `rgba(79, 70, 229, ${0.24 * presence})`);
          lineGrad.addColorStop(0.75, `rgba(37, 99, 235, ${0.1 * presence})`);
          lineGrad.addColorStop(1, 'rgba(37, 99, 235, 0)');
        }

        ctx.strokeStyle = lineGrad;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let c = minCol; c <= maxCol; c++) {
          const x = c * GRID_SIZE + 0.5;
          ctx.moveTo(x, Math.max(0, smoothY - LIGHT_RADIUS));
          ctx.lineTo(x, Math.min(height, smoothY + LIGHT_RADIUS));
        }
        for (let r = minRow; r <= maxRow; r++) {
          const y = r * GRID_SIZE + 0.5;
          ctx.moveTo(Math.max(0, smoothX - LIGHT_RADIUS), y);
          ctx.lineTo(Math.min(width, smoothX + LIGHT_RADIUS), y);
        }
        ctx.stroke();

        // Crisp glowing intersection dots right near cursor
        for (let c = minCol; c <= maxCol; c++) {
          const x = c * GRID_SIZE + 0.5;
          const dx = x - smoothX;
          for (let r = minRow; r <= maxRow; r++) {
            const y = r * GRID_SIZE + 0.5;
            const dy = y - smoothY;
            const dist = Math.hypot(dx, dy);
            if (dist > LIGHT_RADIUS * 0.72) continue;
            const falloff = 1 - dist / (LIGHT_RADIUS * 0.72);
            const alpha = falloff * falloff * presence * (isDark ? 0.9 : 0.65);
            const dotRgb = c % 2 === 0 ? colorRgb('violet', isDark) : colorRgb('blue', isDark);
            ctx.fillStyle = `rgba(${dotRgb}, ${alpha})`;
            ctx.beginPath();
            ctx.arc(x, y, 1.35 + falloff * 0.9, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        ctx.restore();
      }

      // 3. Sleek traveling light pulses gliding along exact grid lines
      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i];
        p.pos += p.dir * p.speed * dt;
        p.life -= dt * 0.36;

        const outOfBounds =
          p.axis === 'h'
            ? p.dir === 1
              ? p.pos - p.length > width
              : p.pos + p.length < 0
            : p.dir === 1
            ? p.pos - p.length > height
            : p.pos + p.length < 0;

        if (p.life <= 0 || outOfBounds) {
          pulses.splice(i, 1);
          continue;
        }

        const fixed = p.index * GRID_SIZE + 0.5;
        const tail = p.pos - p.dir * p.length;
        const rgb = colorRgb(p.color, isDark);
        const alpha = Math.min(1, p.life * 1.4) * (isDark ? 0.78 : 0.5);

        const grad =
          p.axis === 'h'
            ? ctx.createLinearGradient(tail, fixed, p.pos, fixed)
            : ctx.createLinearGradient(fixed, tail, fixed, p.pos);
        grad.addColorStop(0, `rgba(${rgb}, 0)`);
        grad.addColorStop(0.75, `rgba(${rgb}, ${alpha * 0.65})`);
        grad.addColorStop(1, `rgba(${rgb}, ${alpha})`);

        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        if (p.axis === 'h') {
          ctx.moveTo(tail, fixed);
          ctx.lineTo(p.pos, fixed);
        } else {
          ctx.moveTo(fixed, tail);
          ctx.lineTo(fixed, p.pos);
        }
        ctx.stroke();

        // Tiny bright head glint
        ctx.fillStyle = isDark
          ? `rgba(255, 255, 255, ${alpha * 0.85})`
          : `rgba(${rgb}, ${alpha * 0.9})`;
        ctx.beginPath();
        if (p.axis === 'h') {
          ctx.arc(p.pos, fixed, 1.5, 0, Math.PI * 2);
        } else {
          ctx.arc(fixed, p.pos, 1.5, 0, Math.PI * 2);
        }
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [containerRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0"
    />
  );
}

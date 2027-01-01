import { useLayoutEffect, useRef } from 'react';
import { useTheme } from '../context/ThemeContext';

/**
 * Interactive 3D nested halftone blueprint cube.
 * Features spring-velocity orbital tilt, breathing z-layer expansion,
 * inner wireframe core, and travelling luminous iris energy waves.
 */
export function HalftoneCube({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { theme, paletteConfig } = useTheme();
  const isDark = theme === 'dark';

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const [ar, ag, ab] = paletteConfig.accentRgb;
    const [dr, dg, db] = paletteConfig.accentDeepRgb;
    let rafId = 0;
    let inView = true;

    // Spring-damped orbital state driven by pointer position & velocity
    let rx = 0.56;
    let ry = 0.78;
    let vx = 0;
    let vy = 0;
    let targetRx = 0.56;
    let targetRy = 0.78;
    let pointerBoost = 0;
    let targetBoost = 0;

    type Pt = {
      x: number;
      y: number;
      z: number;
      alpha: number;
      size: number;
      layer: 'outer' | 'inner';
      phase: number;
    };
    const points: Pt[] = [];

    const addFace = (
      uSteps: number,
      vSteps: number,
      fn: (u: number, v: number) => [number, number, number]
    ) => {
      for (let i = 0; i <= uSteps; i++) {
        for (let j = 0; j <= vSteps; j++) {
          const u = i / uSteps;
          const v = j / vSteps;
          const edgeDist = Math.min(u, 1 - u, v, 1 - v);
          // Architectural carved inner aperture
          if (edgeDist > 0.22 && edgeDist < 0.35) continue;
          const [x, y, z] = fn(u * 2 - 1, v * 2 - 1);
          const shade = edgeDist < 0.22 ? 0.96 : 0.48;
          points.push({
            x,
            y,
            z,
            alpha: shade,
            size: edgeDist < 0.1 ? 1.65 : 1.08,
            layer: 'outer',
            phase: (x + y + z) * 1.4,
          });
        }
      }
    };

    const steps = 19;
    addFace(steps, steps, (u, v) => [u, -1, v]);
    addFace(steps, steps, (u, v) => [1, u, v]);
    addFace(steps, steps, (u, v) => [u, v, 1]);

    // Inner nested solid-matrix core cube
    const s = 0.44;
    const innerSteps = 8;
    for (let i = 0; i <= innerSteps; i++) {
      for (let j = 0; j <= innerSteps; j++) {
        const u = (i / innerSteps) * 2 - 1;
        const v = (j / innerSteps) * 2 - 1;
        points.push({ x: u * s, y: -s, z: v * s, alpha: 0.85, size: 1.25, layer: 'inner', phase: u + v });
        points.push({ x: s, y: u * s, z: v * s, alpha: 0.72, size: 1.12, layer: 'inner', phase: u - v });
        points.push({ x: u * s, y: v * s, z: s, alpha: 0.78, size: 1.18, layer: 'inner', phase: v - u });
      }
    }

    // Precision wireframe vertices for subtle floating inner blueprint cage
    const edgePairs: [[number, number, number], [number, number, number]][] = [];
    const c = 0.46;
    const verts: [number, number, number][] = [
      [-c, -c, -c], [c, -c, -c], [c, c, -c], [-c, c, -c],
      [-c, -c, c], [c, -c, c], [c, c, c], [-c, c, c],
    ];
    const edges = [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7],
    ];
    for (const [a, b] of edges) edgePairs.push([verts[a], verts[b]]);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      targetRy = 0.78 + nx * 0.42;
      targetRx = 0.56 + ny * 0.28;
      targetBoost = 1;
    };

    const onLeave = () => {
      targetBoost = 0;
    };

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? true;
        if (visible && !inView) {
          inView = true;
          if (!prefersReduced) rafId = requestAnimationFrame(render);
        } else if (!visible) {
          inView = false;
          cancelAnimationFrame(rafId);
        }
      },
      { threshold: 0.02 }
    );

    const render = (now: number) => {
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      ctx.clearRect(0, 0, w, h);

      const t = prefersReduced ? 0 : now * 0.001;

      // Ambient continuous breathing orbit layered with spring pointer inertia
      const autoRy = Math.sin(t * 0.34) * 0.14;
      const autoRx = Math.cos(t * 0.26) * 0.08;

      vx = (vx + (targetRx + autoRx - rx) * 0.055) * 0.8;
      vy = (vy + (targetRy + autoRy - ry) * 0.055) * 0.8;
      rx += vx;
      ry += vy;
      pointerBoost += (targetBoost - pointerBoost) * 0.05;

      const cosY = Math.cos(ry);
      const sinY = Math.sin(ry);
      const cosX = Math.cos(rx);
      const sinX = Math.sin(rx);

      // Gentle breathing layer expansion (outer expands slightly away from inner core)
      const outerBreath = 1 + Math.sin(t * 0.85) * 0.032 + pointerBoost * 0.04;
      const innerBreath = 1 - Math.sin(t * 0.85) * 0.04;
      const floatY = Math.sin(t * 0.72) * 5;

      const scale = Math.min(w, h) * 0.29;
      const cx = w * 0.52;
      const cy = h * 0.48 + floatY;

      // Soft ambient core halo behind inner cube
      const coreHalo = ctx.createRadialGradient(cx, cy, 0, cx, cy, scale * 0.95);
      if (isDark) {
        coreHalo.addColorStop(0, `rgba(${ar}, ${ag}, ${ab}, ${(0.18 + pointerBoost * 0.08).toFixed(3)})`);
        coreHalo.addColorStop(0.5, `rgba(${dr}, ${dg}, ${db}, 0.05)`);
        coreHalo.addColorStop(1, `rgba(${dr}, ${dg}, ${db}, 0)`);
      } else {
        coreHalo.addColorStop(0, `rgba(${dr}, ${dg}, ${db}, ${(0.14 + pointerBoost * 0.05).toFixed(3)})`);
        coreHalo.addColorStop(0.5, `rgba(${ar}, ${ag}, ${ab}, 0.04)`);
        coreHalo.addColorStop(1, `rgba(${ar}, ${ag}, ${ab}, 0)`);
      }
      ctx.fillStyle = coreHalo;
      ctx.fillRect(0, 0, w, h);

      // Calibrated circular compass ring orbiting the cube, responsive to pointer angle & velocity
      const compassOuterR = scale * (1.62 + pointerBoost * 0.045);
      const compassInnerR = compassOuterR - 8;
      const compassAngle = ry * 0.62 + rx * 0.28 + (prefersReduced ? 0 : t * 0.06);
      const pointerAngle = Math.atan2(targetRx - 0.56, targetRy - 0.78);
      const ringBaseAlpha = isDark ? 0.16 + pointerBoost * 0.1 : 0.18 + pointerBoost * 0.08;

      ctx.save();
      ctx.translate(cx, cy);

      // Subtle outer & inner circular hairline tracks
      ctx.beginPath();
      ctx.arc(0, 0, compassOuterR, 0, Math.PI * 2);
      ctx.strokeStyle = isDark
        ? `rgba(${ar}, ${ag}, ${ab}, ${(ringBaseAlpha * 0.9).toFixed(3)})`
        : `rgba(${dr}, ${dg}, ${db}, ${(ringBaseAlpha * 0.95).toFixed(3)})`;
      ctx.lineWidth = 0.85;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, compassInnerR, 0, Math.PI * 2);
      ctx.strokeStyle = isDark
        ? `rgba(${dr}, ${dg}, ${db}, ${(ringBaseAlpha * 0.55).toFixed(3)})`
        : `rgba(${dr}, ${dg}, ${db}, ${(ringBaseAlpha * 0.5).toFixed(3)})`;
      ctx.lineWidth = 0.6;
      ctx.stroke();

      // Rotating degree ticks & cardinal markers
      ctx.save();
      ctx.rotate(compassAngle);
      const totalTicks = 48;
      for (let i = 0; i < totalTicks; i++) {
        const a = (i / totalTicks) * Math.PI * 2;
        const isCardinal = i % 12 === 0;
        const isMajor = i % 4 === 0;
        const len = isCardinal ? 9 : isMajor ? 5.5 : 3;
        const r0 = compassOuterR - len * 0.5;
        const r1 = compassOuterR + len * 0.5;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
        ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
        ctx.strokeStyle = isDark
          ? `rgba(${ar}, ${ag}, ${ab}, ${(isCardinal ? 0.58 + pointerBoost * 0.25 : isMajor ? 0.3 : 0.14).toFixed(3)})`
          : `rgba(${dr}, ${dg}, ${db}, ${(isCardinal ? 0.62 + pointerBoost * 0.2 : isMajor ? 0.32 : 0.15).toFixed(3)})`;
        ctx.lineWidth = isCardinal ? 1.3 : 0.75;
        ctx.stroke();

        // Cardinal micro-diamonds
        if (isCardinal) {
          const dmR = compassOuterR + 10;
          const dx = Math.cos(a) * dmR;
          const dy = Math.sin(a) * dmR;
          ctx.fillStyle = isDark
            ? `rgba(${ar}, ${ag}, ${ab}, ${(0.45 + pointerBoost * 0.35).toFixed(3)})`
            : `rgba(${dr}, ${dg}, ${db}, ${(0.5 + pointerBoost * 0.3).toFixed(3)})`;
          ctx.save();
          ctx.translate(dx, dy);
          ctx.rotate(a + Math.PI / 4);
          ctx.fillRect(-2, -2, 4, 4);
          ctx.restore();
        }
      }
      ctx.restore();

      // Mouse-tracking luminous Champagne Gold heading arc & needle pip
      const arcSpan = 0.55 + pointerBoost * 0.32;
      ctx.beginPath();
      ctx.arc(0, 0, compassOuterR, pointerAngle - arcSpan, pointerAngle + arcSpan);
      ctx.strokeStyle = isDark
        ? `rgba(${ar}, ${ag}, ${ab}, ${(0.45 + pointerBoost * 0.45).toFixed(3)})`
        : `rgba(${dr}, ${dg}, ${db}, ${(0.52 + pointerBoost * 0.35).toFixed(3)})`;
      ctx.lineWidth = 1.65;
      ctx.lineCap = 'round';
      ctx.stroke();

      const nx = Math.cos(pointerAngle) * compassOuterR;
      const ny = Math.sin(pointerAngle) * compassOuterR;
      ctx.beginPath();
      ctx.arc(nx, ny, 2.3 + pointerBoost * 0.8, 0, Math.PI * 2);
      ctx.fillStyle = isDark ? `rgba(${ar}, ${ag}, ${ab}, 0.95)` : `rgba(${dr}, ${dg}, ${db}, 0.92)`;
      ctx.fill();

      ctx.restore();

      const project = (x: number, y: number, z: number): [number, number, number] => {
        const x1 = x * cosY - z * sinY;
        const z1 = x * sinY + z * cosY;
        const y2 = y * cosX - z1 * sinX;
        const z2 = y * sinX + z1 * cosX;
        const persp = 3.7 / (4.35 - z2 * 0.58);
        return [cx + x1 * scale * persp, cy + y2 * scale * persp, z2];
      };

      // Subtle connecting wireframe cage around inner cube
      ctx.strokeStyle = isDark
        ? `rgba(${ar}, ${ag}, ${ab}, 0.24)`
        : `rgba(${dr}, ${dg}, ${db}, 0.28)`;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      for (const [a, b] of edgePairs) {
        const [ax, ay] = project(a[0] * innerBreath, a[1] * innerBreath, a[2] * innerBreath);
        const [bx, by] = project(b[0] * innerBreath, b[1] * innerBreath, b[2] * innerBreath);
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
      }
      ctx.stroke();

      // Travelling luminous iris wave across 3D cube matrix
      const waveCoord = ((t * 0.85) % 4.6) - 2.3;

      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        const m = p.layer === 'outer' ? outerBreath : innerBreath;
        const [sx, sy, z2] = project(p.x * m, p.y * m, p.z * m);

        const depthAlpha = Math.max(0.1, Math.min(1, (z2 + 1.45) / 2.55));
        const scanFade = Math.max(0.2, Math.min(1, 1 - (sy / Math.max(1, h) - 0.58) * 0.78));

        // Luminous wave energy
        const waveDist = Math.abs((p.x + p.y + p.z) * 0.65 - waveCoord);
        const waveEnergy = prefersReduced ? 0 : Math.max(0, 1 - waveDist / 0.72);
        const energyBoost = waveEnergy * waveEnergy;

        const baseAlpha = p.alpha * depthAlpha * scanFade * (p.layer === 'inner' ? 0.78 : 0.64);
        const alpha = Math.min(1, baseAlpha + energyBoost * 0.45);
        if (alpha < 0.04) continue;

        const dotSize = p.size * (1.1 + energyBoost * 0.65);

        if (isDark) {
          if (energyBoost > 0.15) {
            ctx.fillStyle = `rgba(${ar}, ${ag}, ${ab}, ${alpha.toFixed(3)})`;
          } else if (p.layer === 'inner') {
            ctx.fillStyle = `rgba(${Math.round(ar * 0.92)}, ${Math.round(ag * 0.92)}, ${Math.round(ab * 0.92)}, ${alpha.toFixed(3)})`;
          } else {
            const mix = 0.28 + depthAlpha * 0.52;
            const r = Math.round(dr + (ar - dr) * mix);
            const g = Math.round(dg + (ag - dg) * mix);
            const b = Math.round(db + (ab - db) * mix);
            ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
          }
        } else {
          if (energyBoost > 0.15) {
            ctx.fillStyle = `rgba(${dr}, ${dg}, ${db}, ${Math.min(1, alpha + 0.14).toFixed(3)})`;
          } else if (p.layer === 'inner') {
            ctx.fillStyle = `rgba(39, 39, 42, ${(alpha * 0.92).toFixed(3)})`;
          } else {
            const v = Math.round(24 + depthAlpha * 42);
            ctx.fillStyle = `rgba(${v}, ${v}, ${v}, ${(alpha * 0.9).toFixed(3)})`;
          }
        }

        ctx.fillRect(sx - dotSize * 0.5, sy - dotSize * 0.5, dotSize, dotSize);
      }

      if (!prefersReduced && inView) {
        rafId = requestAnimationFrame(render);
      }
    };

    resize();
    io.observe(canvas);
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    render(performance.now());

    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
    };
  }, [isDark, paletteConfig]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    />
  );
}

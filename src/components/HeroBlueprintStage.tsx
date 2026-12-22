import { useRef, useState } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion';
import { PREMIUM_EASE } from './MotionPrimitives';

interface HeroBlueprintStageProps {
  imageY: MotionValue<number>;
  imageScale: MotionValue<number>;
}

/**
 * Interactive 3D perspective hero stage with subtle mouse-reactive tilt,
 * border spotlight sheen, surface gloss, museum-toned dark-mode framing,
 * and layered geometric accent elements that float gently toward the pointer.
 */
export function HeroBlueprintStage({ imageY, imageScale }: HeroBlueprintStageProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(false);

  // Normalized pointer coordinates (-0.5 to 0.5)
  const normX = useMotionValue(0);
  const normY = useMotionValue(0);
  // Pixel pointer coordinates inside the card for spotlight/border sheen
  const pxX = useMotionValue(280);
  const pxY = useMotionValue(175);

  const springCfg = { stiffness: 180, damping: 24, mass: 0.6 };
  const smoothX = useSpring(normX, springCfg);
  const smoothY = useSpring(normY, springCfg);
  const smoothPxX = useSpring(pxX, { stiffness: 220, damping: 28 });
  const smoothPxY = useSpring(pxY, { stiffness: 220, damping: 28 });

  // Subtle magnetic 3D card tilt toward cursor
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-6, 6]);
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [5.5, -5.5]);

  // Layered parallax inside the frame (artwork moves slightly, floating accents move further)
  const artShiftX = useTransform(smoothX, [-0.5, 0.5], [-6, 6]);
  const artShiftY = useTransform(smoothY, [-0.5, 0.5], [-5, 5]);
  const floatBackX = useTransform(smoothX, [-0.5, 0.5], [-14, 14]);
  const floatBackY = useTransform(smoothY, [-0.5, 0.5], [-12, 12]);
  const floatFrontX = useTransform(smoothX, [-0.5, 0.5], [-24, 24]);
  const floatFrontY = useTransform(smoothY, [-0.5, 0.5], [-18, 18]);

  // Dynamic glass reflection + cursor spotlight
  const surfaceGlare = useMotionTemplate`radial-gradient(360px circle at ${smoothPxX}px ${smoothPxY}px, rgba(167, 139, 250, 0.22), rgba(96, 165, 250, 0.08) 42%, transparent 72%)`;
  const borderGlow = useMotionTemplate`radial-gradient(280px circle at ${smoothPxX}px ${smoothPxY}px, rgba(139, 92, 246, 0.65), rgba(59, 130, 246, 0.35) 40%, transparent 75%)`;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    normX.set(x / rect.width - 0.5);
    normY.set(y / rect.height - 0.5);
    pxX.set(x);
    pxY.set(y);
  };

  const handlePointerEnter = () => setHovered(true);
  const handlePointerLeave = () => {
    setHovered(false);
    normX.set(0);
    normY.set(0);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 28, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.72, delay: 0.14, ease: PREMIUM_EASE }}
      className="relative lg:col-span-6 [perspective:1200px]"
    >
      {/* Subtle ambient glow behind card matching violet/blue isometric palette */}
      <motion.div
        aria-hidden="true"
        animate={{ opacity: hovered ? 0.85 : 0.45 }}
        transition={{ duration: 0.4 }}
        className="pointer-events-none absolute -inset-4 rounded-[28px] bg-gradient-to-tr from-violet-600/20 via-indigo-500/10 to-sky-500/20 blur-2xl dark:from-violet-600/25 dark:via-indigo-500/12 dark:to-sky-400/20"
      />

      {/* Interactive 3D Card */}
      <motion.div
        ref={stageRef}
        onPointerMove={handlePointerMove}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
        }}
        className="group relative rounded-2xl p-px shadow-2xl shadow-slate-900/10 will-change-transform dark:shadow-black/60"
      >
        {/* Default hairline border */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-2xl border hairline-rule"
        />

        {/* Cursor-tracking gradient border illumination */}
        <motion.div
          aria-hidden="true"
          animate={{ opacity: hovered ? 1 : 0 }}
          transition={{ duration: 0.25 }}
          style={{ background: borderGlow }}
          className="pointer-events-none absolute inset-0 rounded-2xl"
        />

        <div className="relative overflow-hidden rounded-[15px] bg-[var(--surface-elevated)]">
          {/* Recessed Artwork Viewport */}
          <div className="relative overflow-hidden bg-[#f4f5f9] dark:bg-[#0e1018]">
            {/* Parallax Isometric Blueprint Artwork */}
            <motion.div
              style={{ x: artShiftX, y: artShiftY }}
              className="will-change-transform"
            >
              <motion.img
                style={{ y: imageY, scale: imageScale }}
                src="/src/assets/images/hero_pattern_blueprint_1797783681922.jpg"
                alt="Isometric illustration of interlocking geometric blocks representing reusable software design patterns"
                referrerPolicy="no-referrer"
                className="aspect-[16/10] w-full scale-[1.06] object-cover transition-[filter] duration-500 will-change-transform dark:brightness-[0.87] dark:contrast-[1.06] dark:saturate-[1.12]"
              />
            </motion.div>

            {/* Dark-mode soft edge vignette so the bright studio plate blends seamlessly into the obsidian frame */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 dark:opacity-100"
              style={{
                background:
                  'radial-gradient(ellipse at 50% 48%, transparent 52%, rgba(14, 16, 24, 0.34) 100%)',
              }}
            />

            {/* Cursor-tracking specular glass sheen */}
            <motion.div
              aria-hidden="true"
              animate={{ opacity: hovered ? 1 : 0 }}
              transition={{ duration: 0.3 }}
              style={{ background: surfaceGlare }}
              className="pointer-events-none absolute inset-0 mix-blend-multiply dark:mix-blend-screen"
            />

            {/* Subtle Floating Depth Layer 1: Geometric Prism Wireframes (move toward mouse) */}
            <motion.div
              aria-hidden="true"
              style={{ x: floatBackX, y: floatBackY }}
              className="pointer-events-none absolute inset-0"
            >
              {/* Top-left floating Creational isometric cube outline */}
              <motion.svg
                width="34"
                height="34"
                viewBox="0 0 36 36"
                fill="none"
                animate={{ y: [0, -5, 0] }}
                transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute left-6 top-6 text-violet-600/70 drop-shadow-[0_4px_12px_rgba(124,58,237,0.28)] transition-opacity duration-300 group-hover:opacity-100 sm:opacity-80"
              >
                <path
                  d="M18 4l12 7v14l-12 7-12-7V11l12-7z"
                  fill="rgba(139, 92, 246, 0.14)"
                  stroke="currentColor"
                  strokeWidth="1.4"
                />
                <path
                  d="M6 11l12 7 12-7M18 18v14"
                  stroke="currentColor"
                  strokeWidth="1.1"
                  strokeOpacity="0.65"
                />
              </motion.svg>

              {/* Bottom-right subtle Structural node connector */}
              <motion.svg
                width="42"
                height="28"
                viewBox="0 0 42 28"
                fill="none"
                animate={{ y: [0, 4, 0] }}
                transition={{ duration: 6.1, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}
                className="absolute bottom-6 right-7 text-blue-600/75 drop-shadow-[0_4px_12px_rgba(37,99,235,0.25)]"
              >
                <path
                  d="M8 19L21 9l13 10"
                  stroke="currentColor"
                  strokeWidth="1.3"
                  strokeDasharray="3 3"
                />
                <circle cx="8" cy="19" r="3.2" fill="rgba(59, 130, 246, 0.25)" stroke="currentColor" strokeWidth="1.4" />
                <circle cx="21" cy="9" r="3.8" fill="rgba(139, 92, 246, 0.25)" stroke="currentColor" strokeWidth="1.4" />
                <circle cx="34" cy="19" r="3.2" fill="rgba(59, 130, 246, 0.25)" stroke="currentColor" strokeWidth="1.4" />
              </motion.svg>
            </motion.div>

            {/* Subtle Floating Depth Layer 2: Precision Drafting Ticks & Amber Node (stronger parallax) */}
            <motion.div
              aria-hidden="true"
              style={{ x: floatFrontX, y: floatFrontY }}
              className="pointer-events-none absolute inset-0"
            >
              {/* Top-right precision diamond */}
              <motion.div
                animate={{ rotate: [45, 45], y: [0, -3, 0] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }}
                className="absolute right-8 top-7 h-3 w-3 rounded-[2px] border border-sky-500/75 bg-sky-400/20 shadow-[0_0_12px_rgba(56,189,248,0.45)]"
              />

              {/* Bottom-left minimal crosshair */}
              <svg
                width="18"
                height="18"
                viewBox="0 0 18 18"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.3"
                className="absolute bottom-7 left-7 text-slate-600/60 transition-colors duration-300 group-hover:text-violet-600"
              >
                <path d="M9 1v16M1 9h16" />
                <circle cx="9" cy="9" r="3.5" strokeOpacity="0.65" />
              </svg>
            </motion.div>

            {/* Subtle corner registration brackets */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-3 h-3 w-3 border-l border-t border-slate-500/35 transition-colors duration-300 group-hover:border-violet-500/75"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-3 h-3 w-3 border-r border-t border-slate-500/35 transition-colors duration-300 group-hover:border-violet-500/75"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-3 left-3 h-3 w-3 border-b border-l border-slate-500/35 transition-colors duration-300 group-hover:border-blue-500/75"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-3 right-3 h-3 w-3 border-b border-r border-slate-500/35 transition-colors duration-300 group-hover:border-blue-500/75"
            />
          </div>

          {/* Crisp Hairline Metadata Footer */}
          <div className="relative flex items-center justify-between border-t hairline-rule bg-[var(--surface-elevated)] px-5 py-3 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono tabular-nums">23 GoF patterns</span>
            <span>Python · Java · JavaScript · C++</span>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

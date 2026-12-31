import { Easing } from 'remotion';

/**
 * Locked deterministic motion grammar for evergreen-doc-engine.
 * Every transform, blur, mask, and opacity MUST be driven strictly by
 * Remotion's useCurrentFrame(), interpolate(), and spring().
 * Never use real-time GSAP tickers, setTimeout, or requestAnimationFrame.
 */
export const MOTION_SPECS = {
  fps: 30,
  /** Default architectural cubic-bezier(0.22, 1, 0.36, 1) */
  easingBezier: [0.22, 1, 0.36, 1] as const,
  easing: Easing.bezier(0.22, 1, 0.36, 1),
  /** Locked parallax multipliers per depth layer */
  parallax: {
    bg: 0.25,
    mid: 0.6,
    fg: 1.0,
    overlay: 1.25,
  },
  /** Z-plane offsets (px) */
  zOffsets: {
    bg: -240,
    mid: -75,
    fg: 0,
    overlay: 115,
  },
  /** Overscan scale boosts so parallax pans never expose edges */
  scaleBoosts: {
    bg: 1.2,
    mid: 1.08,
    fg: 1.0,
    overlay: 1.03,
  },
  /** Gaussian depth-of-field blur (px): bg strictly 4px-8px, foreground always sharp (0px) */
  dofBlur: {
    bgMin: 4,
    bgDefault: 6,
    bgMax: 8,
    mid: 1.5,
    fg: 0,
    overlay: 0.35,
  },
  /** Dedicated scene-to-scene transition duration bounds @ 30 FPS */
  transitionFrames: {
    min: 12,
    default: 15,
    max: 18,
  },
} as const;

export const clampTransitionFrames = (frames?: number): number => {
  const raw = frames ?? MOTION_SPECS.transitionFrames.default;
  return Math.max(
    MOTION_SPECS.transitionFrames.min,
    Math.min(MOTION_SPECS.transitionFrames.max, Math.round(raw))
  );
};

export const clampBgBlur = (blurPx?: number): number => {
  const raw = blurPx ?? MOTION_SPECS.dofBlur.bgDefault;
  return Math.max(
    MOTION_SPECS.dofBlur.bgMin,
    Math.min(MOTION_SPECS.dofBlur.bgMax, raw)
  );
};

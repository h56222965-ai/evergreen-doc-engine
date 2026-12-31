import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { clampTransitionFrames, MOTION_SPECS } from './motionSpecs';
import { useTheme } from './ThemeProvider';

export type TransitionType =
  | 'glass_pass_through'
  | 'zoom_through'
  | 'paper_tear'
  | 'ink_splash'
  | 'whip_pan'
  | 'match_cut';

export const TRANSITION_TYPES: readonly TransitionType[] = [
  'glass_pass_through',
  'zoom_through',
  'paper_tear',
  'ink_splash',
  'whip_pan',
  'match_cut',
] as const;

export interface SceneTransitionProps {
  type: TransitionType;
  /** Strictly clamped to 12–18 frames @ 30 FPS */
  transitionFrames?: number;
  sceneDurationInFrames: number;
  /** Enable outgoing tail overlap (defaults true for adjacent scene blending) */
  overlapOut?: boolean;
  children: React.ReactNode;
}

/**
 * Deterministic frame-locked scene-to-scene parallax transition wrapper.
 * Strictly driven by useCurrentFrame() + interpolate() + MOTION_SPECS.easing.
 * Zero real-time tickers, timeouts, or requestAnimationFrame.
 */
export const SceneTransition: React.FC<SceneTransitionProps> = ({
  type,
  transitionFrames,
  sceneDurationInFrames,
  overlapOut = true,
  children,
}) => {
  const frame = useCurrentFrame();
  const theme = useTheme();
  const dur = clampTransitionFrames(transitionFrames);

  // Incoming transition progress: 0 -> 1 over first `dur` frames
  const pIn = interpolate(frame, [0, dur], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: MOTION_SPECS.easing,
  });

  // Outgoing overlap progress: 0 -> 1 over final `dur` frames
  const outStart = Math.max(dur, sceneDurationInFrames - dur);
  const pOut = overlapOut
    ? interpolate(frame, [outStart, sceneDurationInFrames], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: MOTION_SPECS.easing,
      })
    : 0;

  let wrapperStyle: React.CSSProperties = {
    width: '100%',
    height: '100%',
    position: 'absolute',
    inset: 0,
    transformOrigin: '50% 50%',
  };

  let overlayElement: React.ReactNode = null;

  switch (type) {
    case 'glass_pass_through': {
      const scale =
        pIn < 1
          ? interpolate(pIn, [0, 1], [1.14, 1.0])
          : interpolate(pOut, [0, 1], [1.0, 0.94]);
      const blurIn = interpolate(pIn, [0, 1], [9, 0]);
      const blurOut = interpolate(pOut, [0, 1], [0, 6]);
      const blur = Math.max(blurIn, blurOut);
      const opacity = Math.min(
        interpolate(pIn, [0, 0.65], [0, 1], { extrapolateRight: 'clamp' }),
        interpolate(pOut, [0.35, 1], [1, 0], { extrapolateLeft: 'clamp' })
      );
      const sheenX = interpolate(pIn, [0, 1], [-120, 160]);
      wrapperStyle = {
        ...wrapperStyle,
        transform: `scale(${scale})`,
        filter: blur > 0.15 ? `blur(${blur}px)` : undefined,
        opacity,
      };
      if (pIn < 1) {
        overlayElement = (
          <div
            style={{
              position: 'absolute',
              top: '-20%',
              bottom: '-20%',
              left: `${sheenX}%`,
              width: '32%',
              transform: 'skewX(-22deg)',
              background:
                'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.28) 50%, transparent 100%)',
              pointerEvents: 'none',
            }}
          />
        );
      }
      break;
    }

    case 'zoom_through': {
      const scale =
        pIn < 1
          ? interpolate(pIn, [0, 1], [0.84, 1.0])
          : interpolate(pOut, [0, 1], [1.0, 1.28]);
      const blurIn = interpolate(pIn, [0, 0.75, 1], [8, 1.5, 0]);
      const blurOut = interpolate(pOut, [0, 1], [0, 8]);
      const blur = Math.max(blurIn, blurOut);
      const opacity = Math.min(
        interpolate(pIn, [0, 0.5], [0, 1], { extrapolateRight: 'clamp' }),
        interpolate(pOut, [0.3, 1], [1, 0], { extrapolateLeft: 'clamp' })
      );
      wrapperStyle = {
        ...wrapperStyle,
        transform: `scale(${scale})`,
        filter: blur > 0.15 ? `blur(${blur}px)` : undefined,
        opacity,
      };
      break;
    }

    case 'paper_tear': {
      // Jagged diagonal archival tear wipe reveal
      const pct = interpolate(pIn, [0, 1], [0, 128]);
      const clipIn =
        pIn < 1
          ? `polygon(0% 0%, ${pct}% 0%, ${Math.max(0, pct - 6)}% 24%, ${Math.max(0, pct - 1)}% 49%, ${Math.max(0, pct - 8)}% 74%, ${Math.max(0, pct - 2)}% 100%, 0% 100%)`
          : undefined;
      const opacityOut = interpolate(pOut, [0.45, 1], [1, 0], { extrapolateLeft: 'clamp' });
      const slideX = interpolate(pIn, [0, 1], [-24, 0]);
      wrapperStyle = {
        ...wrapperStyle,
        clipPath: clipIn,
        WebkitClipPath: clipIn,
        transform: `translate3d(${slideX}px, 0, 0)`,
        opacity: opacityOut,
      };
      if (pIn < 1) {
        overlayElement = (
          <div
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: `${Math.min(100, pct - 2)}%`,
              width: 14,
              backgroundColor: theme.paper,
              boxShadow: '0 0 24px rgba(0,0,0,0.8)',
              transform: 'skewX(-3deg)',
              pointerEvents: 'none',
            }}
          />
        );
      }
      break;
    }

    case 'ink_splash': {
      const r = interpolate(pIn, [0, 1], [0, 130]);
      const opacityOut = interpolate(pOut, [0.4, 1], [1, 0], { extrapolateLeft: 'clamp' });
      const clipIn = pIn < 1 ? `circle(${r}% at 50% 50%)` : undefined;
      wrapperStyle = {
        ...wrapperStyle,
        clipPath: clipIn,
        WebkitClipPath: clipIn,
        opacity: opacityOut,
      };
      if (pIn < 1) {
        overlayElement = (
          <AbsoluteFill
            style={{
              pointerEvents: 'none',
              background: `radial-gradient(circle at 50% 50%, transparent ${Math.max(0, r - 6)}%, ${theme.accentPrimary}88 ${r}%, transparent ${r + 4}%)`,
            }}
          />
        );
      }
      break;
    }

    case 'whip_pan': {
      const txIn = interpolate(pIn, [0, 1], [115, 0]);
      const txOut = interpolate(pOut, [0, 1], [0, -115]);
      const tx = pIn < 1 ? txIn : txOut;
      const blur = Math.max(
        interpolate(pIn, [0, 0.5, 1], [10, 4, 0]),
        interpolate(pOut, [0, 0.5, 1], [0, 4, 10])
      );
      wrapperStyle = {
        ...wrapperStyle,
        transform: `translate3d(${tx}%, 0, 0) scale(${pIn < 1 || pOut > 0 ? 1.03 : 1.0})`,
        filter: blur > 0.2 ? `blur(${blur}px)` : undefined,
      };
      break;
    }

    case 'match_cut':
    default: {
      // Crisp micro-scale editorial match cut aligned on optical center
      const scale =
        pIn < 1
          ? interpolate(pIn, [0, 1], [1.05, 1.0])
          : interpolate(pOut, [0, 1], [1.0, 0.985]);
      const opacity = Math.min(
        interpolate(pIn, [0, 0.55], [0.25, 1], { extrapolateRight: 'clamp' }),
        interpolate(pOut, [0.45, 1], [1, 0.15], { extrapolateLeft: 'clamp' })
      );
      wrapperStyle = {
        ...wrapperStyle,
        transform: `scale(${scale})`,
        opacity,
      };
      break;
    }
  }

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <div style={wrapperStyle}>{children}</div>
      {overlayElement}
    </AbsoluteFill>
  );
};

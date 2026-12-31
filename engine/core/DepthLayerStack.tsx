import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { useCameraState } from './CameraRig';
import { clampBgBlur, MOTION_SPECS } from './motionSpecs';
import { useTheme } from './ThemeProvider';

export type DepthLayerRole = 'bg' | 'mid' | 'fg' | 'overlay';

export interface DepthLayerStackProps {
  background?: React.ReactNode;
  midground?: React.ReactNode;
  foreground: React.ReactNode;
  overlay?: React.ReactNode;
  focus?: 'bg' | 'mid' | 'fg';
  bgBlurPx?: number;
  showGrid?: boolean;
  showDustMotes?: boolean;
  seed?: number;
}

const LAYER_CONFIG: Record<
  DepthLayerRole,
  { parallax: number; zOffset: number; scaleBoost: number; defaultBlur: number }
> = {
  bg: {
    parallax: MOTION_SPECS.parallax.bg,
    zOffset: MOTION_SPECS.zOffsets.bg,
    scaleBoost: MOTION_SPECS.scaleBoosts.bg,
    defaultBlur: MOTION_SPECS.dofBlur.bgDefault,
  },
  mid: {
    parallax: MOTION_SPECS.parallax.mid,
    zOffset: MOTION_SPECS.zOffsets.mid,
    scaleBoost: MOTION_SPECS.scaleBoosts.mid,
    defaultBlur: MOTION_SPECS.dofBlur.mid,
  },
  fg: {
    parallax: MOTION_SPECS.parallax.fg,
    zOffset: MOTION_SPECS.zOffsets.fg,
    scaleBoost: MOTION_SPECS.scaleBoosts.fg,
    defaultBlur: MOTION_SPECS.dofBlur.fg,
  },
  overlay: {
    parallax: MOTION_SPECS.parallax.overlay,
    zOffset: MOTION_SPECS.zOffsets.overlay,
    scaleBoost: MOTION_SPECS.scaleBoosts.overlay,
    defaultBlur: MOTION_SPECS.dofBlur.overlay,
  },
};

const DustMotes: React.FC<{ seed: number; color: string }> = ({ seed, color }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const motes = useMemo(() => {
    const items: Array<{
      x: number;
      y: number;
      size: number;
      speed: number;
      phase: number;
      opacity: number;
    }> = [];
    for (let i = 0; i < 24; i++) {
      const h1 = Math.sin((i + 1) * 12.9898 + seed * 78.233) * 43758.5453;
      const h2 = Math.sin((i + 1) * 93.9898 + seed * 19.133) * 24634.6345;
      const r1 = h1 - Math.floor(h1);
      const r2 = h2 - Math.floor(h2);
      items.push({
        x: r1 * 100,
        y: r2 * 100,
        size: 1.8 + (i % 5) * 1.1,
        speed: 0.14 + (i % 7) * 0.04,
        phase: i * 1.37,
        opacity: 0.16 + (i % 4) * 0.08,
      });
    }
    return items;
  }, [seed]);

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden' }}>
      {motes.map((m, idx) => {
        const yPos = ((m.y - t * m.speed * 14) % 108 + 108) % 108 - 4;
        const xPos = m.x + Math.sin(t * 0.7 + m.phase) * 2.2;
        const pulse = 0.65 + 0.35 * Math.sin(t * 1.9 + m.phase);
        return (
          <div
            key={idx}
            style={{
              position: 'absolute',
              left: `${xPos}%`,
              top: `${yPos}%`,
              width: m.size,
              height: m.size,
              borderRadius: '50%',
              backgroundColor: color,
              opacity: m.opacity * pulse,
              boxShadow: `0 0 ${m.size * 3.5}px ${color}`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/**
 * 4-Layer 2.5D Depth Stack with locked MOTION_SPECS parallax (0.25 / 0.60 / 1.00 / 1.25),
 * background Gaussian DOF blur strictly 4px-8px, and crisp foreground focus.
 */
export const DepthLayerStack: React.FC<DepthLayerStackProps> = ({
  background,
  midground,
  foreground,
  overlay,
  focus = 'fg',
  bgBlurPx,
  showGrid = true,
  showDustMotes = true,
  seed = 1,
}) => {
  const cam = useCameraState();
  const theme = useTheme();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const lockedBgBlur = clampBgBlur(bgBlurPx);

  const computeTransform = (role: DepthLayerRole): React.CSSProperties => {
    const cfg = LAYER_CONFIG[role];
    const tx = cam.x * cfg.parallax;
    const ty = cam.y * cfg.parallax;
    const s = 1 + (cam.zoom - 1) * cfg.parallax;
    const finalScale = cfg.scaleBoost * s;
    const rot = cam.rotateDeg * (0.35 + cfg.parallax * 0.65);

    let blurPx = cfg.defaultBlur;
    if (role === 'bg') {
      // Strictly keep background DOF blur inside 4px-8px
      blurPx = lockedBgBlur;
    } else if (role === 'fg') {
      // Foreground is ALWAYS kept razor sharp
      blurPx = MOTION_SPECS.dofBlur.fg;
    } else if (focus === role) {
      blurPx = 0;
    }

    return {
      position: 'absolute',
      inset: 0,
      transform: `translate3d(${tx}px, ${ty}px, ${cfg.zOffset}px) scale(${finalScale}) rotate(${rot}deg) rotateX(${cam.tiltXDeg * cfg.parallax}deg) rotateY(${cam.tiltYDeg * cfg.parallax}deg)`,
      transformOrigin: '50% 50%',
      transformStyle: 'preserve-3d',
      filter: blurPx > 0.1 ? `blur(${blurPx}px)` : undefined,
      willChange: 'transform',
    };
  };

  // Slow pulsing studio key light behind the subject
  const glowShiftX = 50 + Math.sin(t * 0.35 + seed) * 14;
  const glowShiftY = 42 + Math.cos(t * 0.27 + seed) * 10;

  return (
    <AbsoluteFill style={{ backgroundColor: theme.bgDeep, overflow: 'hidden' }}>
      {/* Layer 0: Far Atmospheric Background */}
      <div style={computeTransform('bg')}>
        <AbsoluteFill
          style={{
            background: `radial-gradient(circle at ${glowShiftX}% ${glowShiftY}%, ${theme.glowPrimary} 0%, ${theme.bgBase} 48%, ${theme.bgDeep} 100%)`,
          }}
        />
        <AbsoluteFill
          style={{
            background: `radial-gradient(ellipse at ${100 - glowShiftX}% 82%, ${theme.glowSecondary} 0%, transparent 55%)`,
          }}
        />
        {background}
      </div>

      {/* Layer 1: Midground Perspective Grid & Architectural Plane */}
      <div style={computeTransform('mid')}>
        {showGrid && (
          <AbsoluteFill
            style={{
              backgroundImage: `linear-gradient(to right, ${theme.gridColor} 1px, transparent 1px), linear-gradient(to bottom, ${theme.gridColor} 1px, transparent 1px)`,
              backgroundSize: '72px 72px',
              backgroundPosition: `${-t * 14}px ${t * 9}px`,
              maskImage: 'radial-gradient(circle at 50% 50%, black 22%, transparent 86%)',
              WebkitMaskImage: 'radial-gradient(circle at 50% 50%, black 22%, transparent 86%)',
            }}
          />
        )}
        {midground}
      </div>

      {/* Layer 2: Hero Foreground Subject Plane (always razor sharp + realistic drop shadow) */}
      <div
        style={{
          ...computeTransform('fg'),
          filter: 'drop-shadow(0 28px 54px rgba(0, 0, 0, 0.72))',
        }}
      >
        {foreground}
      </div>

      {/* Layer 3: Foreground Optical Overlay (Dust Motes, Light Leaks, HUD) */}
      <div style={{ ...computeTransform('overlay'), pointerEvents: 'none' }}>
        {showDustMotes && <DustMotes seed={seed} color={theme.accentSecondary} />}
        {overlay}
      </div>
    </AbsoluteFill>
  );
};

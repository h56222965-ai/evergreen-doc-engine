import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { useTheme } from './ThemeProvider';

export interface OpticalPolishProps {
  grainOpacity?: number;
  paperOpacity?: number;
  chromaticStrength?: number;
  vignetteStrength?: number;
  letterbox?: boolean;
  showFrameCounter?: boolean;
  actLabel?: string;
}

/**
 * Cinema-grade optical finishing pass:
 * - Animated 35mm film grain (deterministic per-frame seed)
 * - Tactile archival paper fiber texture
 * - Subtle edge chromatic aberration & warm/cool drifting light leak
 * - Deep radial vignette & optional 2.35:1 anamorphic letterbox bars
 */
export const OpticalPolish: React.FC<OpticalPolishProps> = ({
  grainOpacity = 0.085,
  paperOpacity = 0.045,
  chromaticStrength = 1.0,
  vignetteStrength = 0.85,
  letterbox = true,
  showFrameCounter = false,
  actLabel,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const theme = useTheme();
  const t = frame / fps;
  const isVertical = height > width;

  // Shift noise seed every 2 frames to emulate real 12-15fps cinema grain cadence
  const grainSeed = Math.floor(frame / 2) % 97;
  const leakX = 18 + Math.sin(t * 0.29) * 16;
  const leakY = 14 + Math.cos(t * 0.23) * 12;

  const filterId = `doc-film-grain-${grainSeed}`;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden' }}>
      {/* Animated Film Grain */}
      <svg
        width="100%"
        height="100%"
        style={{
          position: 'absolute',
          inset: 0,
          opacity: grainOpacity,
          mixBlendMode: 'overlay',
        }}
      >
        <defs>
          <filter id={filterId} x="0%" y="0%" width="100%" height="100%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.78"
              numOctaves="2"
              seed={grainSeed}
              stitchTiles="stitch"
            />
            <feColorMatrix type="saturate" values="0" />
          </filter>
        </defs>
        <rect width="100%" height="100%" filter={`url(#${filterId})`} />
      </svg>

      {/* Subtle Paper / Archival Fiber Overlay */}
      <AbsoluteFill
        style={{
          opacity: paperOpacity,
          mixBlendMode: 'soft-light',
          backgroundImage: `repeating-linear-gradient(0deg, rgba(255,255,255,0.08) 0px, rgba(255,255,255,0.08) 1px, transparent 1px, transparent 4px),
            repeating-linear-gradient(90deg, rgba(255,255,255,0.04) 0px, rgba(255,255,255,0.04) 1px, transparent 1px, transparent 6px)`,
        }}
      />

      {/* Drifting Optical Light Leak */}
      <AbsoluteFill
        style={{
          mixBlendMode: 'screen',
          opacity: 0.22,
          background: `radial-gradient(circle at ${leakX}% ${leakY}%, ${theme.glowPrimary} 0%, transparent 44%)`,
        }}
      />

      {/* Subtle Edge Chromatic Aberration Fringing */}
      {chromaticStrength > 0 && (
        <AbsoluteFill
          style={{
            boxShadow: `inset ${2.2 * chromaticStrength}px 0 18px rgba(255, 32, 64, 0.14), inset ${-2.2 * chromaticStrength}px 0 18px rgba(34, 211, 238, 0.14)`,
          }}
        />
      )}

      {/* Cinema Radial Vignette */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse at 50% 50%, transparent 44%, ${theme.vignetteColor} 100%)`,
          opacity: vignetteStrength,
        }}
      />

      {/* Optional 2.35:1 Anamorphic Letterbox (only on 16:9 widescreen) */}
      {letterbox && !isVertical && (
        <>
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: '4.5%',
              backgroundColor: '#020204',
              borderBottom: '1px solid rgba(255,255,255,0.04)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              height: '4.5%',
              backgroundColor: '#020204',
              borderTop: '1px solid rgba(255,255,255,0.04)',
            }}
          />
        </>
      )}

      {/* Subtle Editorial Chapter Corner Stamp */}
      {actLabel && (
        <div
          style={{
            position: 'absolute',
            top: isVertical ? 56 : 64,
            left: isVertical ? 40 : 58,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            opacity: 0.78,
            fontFamily: theme.fontMono,
            fontSize: isVertical ? 18 : 15,
            letterSpacing: '0.2em',
            textTransform: 'uppercase',
            color: theme.textMuted,
          }}
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              backgroundColor: theme.accentPrimary,
              boxShadow: `0 0 12px ${theme.accentPrimary}`,
              opacity: 0.6 + 0.4 * Math.sin(t * 4.2),
            }}
          />
          <span>{actLabel}</span>
        </div>
      )}

      {/* Optional Debug Timecode */}
      {showFrameCounter && (
        <div
          style={{
            position: 'absolute',
            top: 64,
            right: 58,
            fontFamily: theme.fontMono,
            fontSize: 13,
            letterSpacing: '0.16em',
            color: theme.textMuted,
            opacity: 0.6,
          }}
        >
          TC {String(Math.floor(t / 60)).padStart(2, '0')}:
          {String(Math.floor(t % 60)).padStart(2, '0')}:
          {String(frame % fps).padStart(2, '0')}
        </div>
      )}
    </AbsoluteFill>
  );
};

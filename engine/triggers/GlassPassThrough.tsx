import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { useTheme } from '../core/ThemeProvider';

export interface GlassPassThroughPayload {
  badgeText?: string;
  title?: string;
  yearLabel?: string;
  detailText?: string;
}

/**
 * Window / Logo zoom-through transition trigger with dynamic optical blur,
 * reflective glass bevel, and diagonal specular light sweep.
 */
export const GlassPassThrough: React.FC<{
  payload: GlassPassThroughPayload;
  headline: string;
  subheadline?: string;
  durationInFrames: number;
}> = ({ payload, headline, subheadline, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const theme = useTheme();
  const isVertical = height > width;

  const p = interpolate(frame, [0, Math.max(durationInFrames, 1)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.18, 0.72, 0.25, 1),
  });

  // Portal zooms outward toward camera so viewer feels like passing through glass
  const frameScale = interpolate(p, [0, 0.55, 1], [0.76, 1.04, 1.48]);
  const innerBlur = interpolate(p, [0, 0.22, 0.8, 1], [10, 0, 0, 3.5]);
  const sheenX = interpolate(p, [0, 1], [-120, 220]);
  const borderOpacity = interpolate(p, [0, 0.25, 0.75, 1], [0, 0.95, 0.85, 0.15]);

  const cardW = isVertical ? 820 : 1120;
  const cardH = isVertical ? 960 : 610;
  const badge = payload.badgeText || payload.yearLabel || 'INSIDE THE FILE';
  const title = payload.title || headline;
  const detail = payload.detailText || subheadline || '';

  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
      {/* Glass Portal Aperture */}
      <div
        style={{
          width: cardW,
          height: cardH,
          borderRadius: 28,
          position: 'relative',
          overflow: 'hidden',
          transform: `scale(${frameScale}) rotateY(${interpolate(p, [0, 1], [-6, 4])}deg) rotateX(${interpolate(p, [0, 1], [3, -2])}deg)`,
          border: `2px solid rgba(255, 255, 255, ${0.28 * borderOpacity})`,
          background: `linear-gradient(135deg, rgba(255,255,255,0.09) 0%, rgba(16,18,26,0.58) 45%, rgba(0,0,0,0.72) 100%)`,
          backdropFilter: 'blur(12px)',
          boxShadow: `0 40px 100px rgba(0,0,0,0.75), inset 0 1px 0 rgba(255,255,255,0.35), 0 0 80px ${theme.glowPrimary}`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: isVertical ? '64px 48px' : '64px 86px',
          textAlign: 'center',
        }}
      >
        {/* Diagonal Glass Light Sweep */}
        <div
          style={{
            position: 'absolute',
            top: '-25%',
            bottom: '-25%',
            left: `${sheenX}%`,
            width: '34%',
            transform: 'skewX(-24deg)',
            background:
              'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.28) 50%, rgba(255,255,255,0) 100%)',
            pointerEvents: 'none',
          }}
        />

        {/* Corner Glass Registration Brackets */}
        {[
          { top: 24, left: 24, borderTop: true, borderLeft: true },
          { top: 24, right: 24, borderTop: true, borderRight: true },
          { bottom: 24, left: 24, borderBottom: true, borderLeft: true },
          { bottom: 24, right: 24, borderBottom: true, borderRight: true },
        ].map((pos, idx) => (
          <div
            key={idx}
            style={{
              position: 'absolute',
              width: 30,
              height: 30,
              top: pos.top,
              left: pos.left,
              right: pos.right,
              bottom: pos.bottom,
              borderTop: pos.borderTop ? `2px solid ${theme.accentPrimary}` : undefined,
              borderLeft: pos.borderLeft ? `2px solid ${theme.accentPrimary}` : undefined,
              borderBottom: pos.borderBottom ? `2px solid ${theme.accentPrimary}` : undefined,
              borderRight: pos.borderRight ? `2px solid ${theme.accentPrimary}` : undefined,
              opacity: 0.9,
            }}
          />
        ))}

        {/* Content visible through the glass */}
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            filter: innerBlur > 0.2 ? `blur(${innerBlur}px)` : undefined,
          }}
        >
          <div
            style={{
              fontFamily: theme.fontMono,
              fontSize: isVertical ? 24 : 20,
              letterSpacing: '0.32em',
              color: theme.accentPrimary,
              textTransform: 'uppercase',
              marginBottom: 24,
              fontWeight: 700,
            }}
          >
            {badge}
          </div>

          <h2
            style={{
              margin: 0,
              fontFamily: theme.fontDisplay,
              fontSize: isVertical ? 76 : 92,
              lineHeight: 0.98,
              letterSpacing: '0.02em',
              textTransform: 'uppercase',
              color: theme.textPrimary,
              textShadow: '0 8px 32px rgba(0,0,0,0.85)',
            }}
          >
            {title}
          </h2>

          {detail && (
            <p
              style={{
                margin: '28px auto 0',
                maxWidth: 760,
                fontFamily: theme.fontSans,
                fontSize: isVertical ? 30 : 28,
                lineHeight: 1.45,
                color: theme.textMuted,
              }}
            >
              {detail}
            </p>
          )}
        </div>
      </div>
    </AbsoluteFill>
  );
};

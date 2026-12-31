import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { useTheme } from '../core/ThemeProvider';

export interface SilhouetteFallbackPayload {
  name?: string;
  alias?: string;
  tagline?: string;
  rimColor?: string;
}

/**
 * Dramatic black silhouette character with pulsing rim-light glow and
 * volumetric spotlight cone (used when no copyright-safe portrait is available).
 */
export const SilhouetteFallback: React.FC<{
  payload: SilhouetteFallbackPayload;
  headline: string;
  subheadline?: string;
}> = ({ payload, headline, subheadline }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const theme = useTheme();
  const isVertical = height > width;
  const t = frame / fps;

  const enter = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 90 },
  });

  const rimColor = payload.rimColor ?? theme.accentPrimary;
  const glowPulse = 0.78 + 0.22 * Math.sin(t * 2.1);
  const floatY = Math.sin(t * 1.1) * 6;
  const name = payload.name || headline;
  const alias = payload.alias || 'UNIDENTIFIED INSIDER';
  const tagline = payload.tagline || subheadline || '';

  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'flex-end' }}>
      {/* Overhead Volumetric Spotlight Cone */}
      <div
        style={{
          position: 'absolute',
          top: '-10%',
          width: isVertical ? 960 : 1200,
          height: '125%',
          background: `conic-gradient(from 180deg at 50% 0%, transparent 152deg, ${rimColor}22 172deg, ${rimColor}44 180deg, ${rimColor}22 188deg, transparent 208deg)`,
          opacity: glowPulse,
          pointerEvents: 'none',
        }}
      />

      {/* Glowing Rim Halo Behind Head/Shoulders */}
      <div
        style={{
          position: 'absolute',
          bottom: isVertical ? 410 : 230,
          width: isVertical ? 540 : 560,
          height: isVertical ? 540 : 560,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${rimColor}66 0%, ${rimColor}22 42%, transparent 72%)`,
          opacity: glowPulse * enter,
          transform: `scale(${0.92 + Math.sin(t * 1.6) * 0.04})`,
        }}
      />

      {/* Vector Silhouette Figure with Crisp Rim Light */}
      <svg
        viewBox="0 0 400 500"
        style={{
          position: 'absolute',
          bottom: isVertical ? 140 : -12,
          height: isVertical ? '58%' : '82%',
          width: 'auto',
          transform: `translateY(${(1 - enter) * 60 + floatY}px)`,
          filter: `drop-shadow(0 -6px 26px ${rimColor}) drop-shadow(0 0 8px ${rimColor}aa)`,
        }}
      >
        {/* Rim Highlight Stroke */}
        <path
          d="M200 42 C152 42 122 82 122 134 C122 176 142 212 164 228 L164 252 C110 264 56 298 34 352 L16 500 L384 500 L366 352 C344 298 290 264 236 252 L236 228 C258 212 278 176 278 134 C278 82 248 42 200 42 Z"
          fill="#06070a"
          stroke={rimColor}
          strokeWidth="3.2"
          strokeOpacity={0.78 * glowPulse}
        />
        {/* Inner Suit Lapels (subtle noir detail) */}
        <path
          d="M164 252 L200 326 L236 252"
          fill="none"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth="2.5"
        />
      </svg>

      {/* Dossier Label Overlay */}
      <div
        style={{
          position: 'relative',
          zIndex: 5,
          textAlign: 'center',
          marginBottom: isVertical ? 140 : 96,
          padding: '0 48px',
          opacity: interpolate(frame, [10, 28], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          }),
        }}
      >
        <div
          style={{
            display: 'inline-block',
            padding: '6px 18px',
            backgroundColor: rimColor,
            color: '#09090b',
            fontFamily: theme.fontMono,
            fontSize: isVertical ? 20 : 17,
            fontWeight: 800,
            letterSpacing: '0.24em',
            textTransform: 'uppercase',
            marginBottom: 14,
          }}
        >
          {alias}
        </div>
        <h2
          style={{
            margin: 0,
            fontFamily: theme.fontDisplay,
            fontSize: isVertical ? 76 : 86,
            lineHeight: 0.98,
            textTransform: 'uppercase',
            color: theme.textPrimary,
            textShadow: '0 10px 36px rgba(0,0,0,0.92)',
          }}
        >
          {name}
        </h2>
        {tagline && (
          <p
            style={{
              margin: '14px auto 0',
              maxWidth: 820,
              fontFamily: theme.fontSerif,
              fontStyle: 'italic',
              fontSize: isVertical ? 28 : 26,
              color: theme.paper,
            }}
          >
            {tagline}
          </p>
        )}
      </div>
    </AbsoluteFill>
  );
};

import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { useTheme } from '../core/ThemeProvider';

export interface FilmstripEvent {
  year: string;
  label: string;
  detail?: string;
}

export interface FilmstripSlidePayload {
  title?: string;
  events?: FilmstripEvent[];
}

const DEFAULT_EVENTS: FilmstripEvent[] = [
  { year: '2010', label: 'The Pitch', detail: 'First Soho loft leased' },
  { year: '2017', label: '$20B Hype', detail: 'SoftBank pours billions in' },
  { year: '2019', label: 'S-1 Filing', detail: 'Red flags exposed publicly' },
  { year: '2023', label: 'Chapter 11', detail: 'The empire files bankruptcy' },
];

/**
 * Perforated 35mm founders / timeline filmstrip sliding horizontally
 * with animated SVG connector line draws between milestone nodes.
 */
export const FilmstripSlide: React.FC<{
  payload: FilmstripSlidePayload;
  headline: string;
  subheadline?: string;
  durationInFrames: number;
}> = ({ payload, headline, subheadline, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const theme = useTheme();
  const isVertical = height > width;

  const events = payload.events && payload.events.length > 0 ? payload.events : DEFAULT_EVENTS;
  const p = interpolate(frame, [0, Math.max(durationInFrames, 1)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  // Gentle horizontal filmstrip glide
  const glideX = interpolate(p, [0, 1], [60, -60]);
  const lineDraw = interpolate(p, [0.06, 0.78], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const sprocketCount = 24;

  return (
    <AbsoluteFill
      style={{
        alignItems: 'center',
        justifyContent: 'center',
        padding: isVertical ? '0 40px' : '0 80px',
      }}
    >
      <div style={{ width: '100%', maxWidth: isVertical ? 960 : 1620 }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 42 }}>
          <div
            style={{
              fontFamily: theme.fontMono,
              fontSize: isVertical ? 20 : 17,
              letterSpacing: '0.28em',
              color: theme.accentSecondary,
              textTransform: 'uppercase',
              marginBottom: 10,
            }}
          >
            CHRONOLOGY // KEY TURNING POINTS
          </div>
          <h2
            style={{
              margin: 0,
              fontFamily: theme.fontDisplay,
              fontSize: isVertical ? 60 : 72,
              textTransform: 'uppercase',
              color: theme.textPrimary,
            }}
          >
            {payload.title || headline}
          </h2>
          {subheadline && (
            <p style={{ margin: '10px 0 0', fontSize: 22, color: theme.textMuted }}>{subheadline}</p>
          )}
        </div>

        {/* 35mm Filmstrip Housing */}
        <div
          style={{
            position: 'relative',
            backgroundColor: '#0b0b0e',
            borderTop: '2px solid rgba(255,255,255,0.12)',
            borderBottom: '2px solid rgba(255,255,255,0.12)',
            padding: '38px 28px',
            borderRadius: 12,
            boxShadow: '0 36px 90px rgba(0,0,0,0.85)',
            transform: `translateX(${isVertical ? 0 : glideX}px) rotate(-0.6deg)`,
            overflow: 'hidden',
          }}
        >
          {/* Top Sprocket Holes */}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 24, opacity: 0.4 }}>
            {Array.from({ length: sprocketCount }).map((_, i) => (
              <div
                key={`top-${i}`}
                style={{
                  width: 24,
                  height: 14,
                  borderRadius: 3,
                  backgroundColor: '#1f232d',
                  border: '1px solid rgba(255,255,255,0.12)',
                }}
              />
            ))}
          </div>

          {/* Animated SVG Connector Line */}
          {!isVertical && (
            <div
              style={{
                position: 'absolute',
                left: 60,
                right: 60,
                top: '50%',
                height: 4,
                backgroundColor: 'rgba(255,255,255,0.1)',
                zIndex: 1,
              }}
            >
              <div
                style={{
                  width: `${lineDraw}%`,
                  height: '100%',
                  backgroundColor: theme.accentPrimary,
                  boxShadow: `0 0 16px ${theme.accentPrimary}`,
                }}
              />
            </div>
          )}

          {/* Event Frames */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: isVertical ? '1fr' : `repeat(${events.length}, minmax(0, 1fr))`,
              gap: isVertical ? 18 : 26,
              position: 'relative',
              zIndex: 2,
            }}
          >
            {events.map((ev, idx) => {
              const reveal = interpolate(
                p,
                [idx * 0.14, idx * 0.14 + 0.24],
                [0, 1],
                { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) }
              );
              return (
                <div
                  key={`${ev.year}-${idx}`}
                  style={{
                    backgroundColor: theme.bgElevated,
                    border: `1.5px solid rgba(255,255,255,0.14)`,
                    borderTop: `4px solid ${idx === events.length - 1 ? theme.accentPrimary : theme.accentSecondary}`,
                    borderRadius: 8,
                    padding: isVertical ? '22px 26px' : '28px 24px',
                    opacity: reveal,
                    transform: `translateY(${(1 - reveal) * 28}px)`,
                    boxShadow: '0 16px 36px rgba(0,0,0,0.55)',
                  }}
                >
                  <div
                    style={{
                      fontFamily: theme.fontDisplay,
                      fontSize: isVertical ? 40 : 44,
                      color: idx === events.length - 1 ? theme.accentPrimary : theme.accentSecondary,
                      letterSpacing: '0.04em',
                    }}
                  >
                    {ev.year}
                  </div>
                  <div
                    style={{
                      marginTop: 8,
                      fontFamily: theme.fontSans,
                      fontWeight: 700,
                      fontSize: isVertical ? 26 : 24,
                      color: theme.textPrimary,
                    }}
                  >
                    {ev.label}
                  </div>
                  {ev.detail && (
                    <div
                      style={{
                        marginTop: 8,
                        fontFamily: theme.fontSans,
                        fontSize: isVertical ? 20 : 18,
                        lineHeight: 1.4,
                        color: theme.textMuted,
                      }}
                    >
                      {ev.detail}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Bottom Sprocket Holes */}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 24, opacity: 0.4 }}>
            {Array.from({ length: sprocketCount }).map((_, i) => (
              <div
                key={`bot-${i}`}
                style={{
                  width: 24,
                  height: 14,
                  borderRadius: 3,
                  backgroundColor: '#1f232d',
                  border: '1px solid rgba(255,255,255,0.12)',
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

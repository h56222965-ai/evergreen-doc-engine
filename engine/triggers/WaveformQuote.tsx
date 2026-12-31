import React from 'react';
import {
  AbsoluteFill,
  Img,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { useTheme } from '../core/ThemeProvider';

export interface WaveformQuotePayload {
  speaker?: string;
  role?: string;
  quote?: string;
  portraitUrl?: string;
  year?: string;
}

/**
 * Editorial PNG portrait / archival monogram frame paired with
 * a live animated audio waveform and kinetic quote callout.
 */
export const WaveformQuote: React.FC<{
  payload: WaveformQuotePayload;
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
    config: { damping: 17, stiffness: 110 },
  });

  const speaker = payload.speaker || headline;
  const role = payload.role || 'RECORDED STATEMENT';
  const quote =
    payload.quote ||
    subheadline ||
    'We are not just building a company. We are elevating the world’s consciousness.';
  const initials = speaker
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0] ?? '')
    .join('')
    .toUpperCase();

  const barCount = isVertical ? 28 : 36;
  const bars = Array.from({ length: barCount }, (_, i) => {
    const wave =
      Math.abs(Math.sin(t * 5.2 + i * 0.45)) * 0.55 +
      Math.abs(Math.sin(t * 2.9 + i * 0.91)) * 0.35 +
      0.12;
    const envelope = Math.sin((i / (barCount - 1)) * Math.PI);
    return Math.max(0.14, Math.min(1, wave * (0.45 + envelope * 0.72)));
  });

  return (
    <AbsoluteFill
      style={{
        alignItems: 'center',
        justifyContent: 'center',
        padding: isVertical ? '0 54px' : '0 120px',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: isVertical ? 'column' : 'row',
          alignItems: 'center',
          gap: isVertical ? 48 : 74,
          maxWidth: isVertical ? 920 : 1420,
          width: '100%',
          opacity: enter,
          transform: `translateY(${(1 - enter) * 44}px)`,
        }}
      >
        {/* Portrait / Silhouette Cutout Card */}
        <div
          style={{
            width: isVertical ? 340 : 380,
            height: isVertical ? 380 : 440,
            flexShrink: 0,
            borderRadius: 18,
            position: 'relative',
            overflow: 'hidden',
            background: `linear-gradient(160deg, ${theme.bgElevated} 0%, ${theme.bgDeep} 100%)`,
            border: `2px solid ${theme.accentPrimary}66`,
            boxShadow: `0 30px 70px rgba(0,0,0,0.78), 0 0 42px ${theme.glowPrimary}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {payload.portraitUrl ? (
            <Img
              src={payload.portraitUrl}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                filter: 'grayscale(100%) contrast(1.18)',
              }}
            />
          ) : (
            <div style={{ textAlign: 'center' }}>
              <div
                style={{
                  fontFamily: theme.fontDisplay,
                  fontSize: 132,
                  color: theme.textPrimary,
                  letterSpacing: '0.06em',
                  opacity: 0.9,
                  textShadow: `0 0 36px ${theme.glowPrimary}`,
                }}
              >
                {initials || 'Q'}
              </div>
              <div
                style={{
                  marginTop: 8,
                  fontFamily: theme.fontMono,
                  fontSize: 14,
                  letterSpacing: '0.24em',
                  color: theme.accentPrimary,
                }}
              >
                AUDIO ARCHIVE
              </div>
            </div>
          )}

          {/* Subtle rim accent bar */}
          <div
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              height: 6,
              backgroundColor: theme.accentPrimary,
            }}
          />
        </div>

        {/* Quote & Live Animated Waveform */}
        <div style={{ flex: 1, textAlign: isVertical ? 'center' : 'left' }}>
          <div
            style={{
              fontFamily: theme.fontMono,
              fontSize: isVertical ? 22 : 18,
              letterSpacing: '0.24em',
              color: theme.accentPrimary,
              textTransform: 'uppercase',
              marginBottom: 20,
            }}
          >
            {speaker} // {role} {payload.year ? `(${payload.year})` : ''}
          </div>

          <blockquote
            style={{
              margin: 0,
              fontFamily: theme.fontSerif,
              fontStyle: 'italic',
              fontSize: isVertical ? 44 : 48,
              lineHeight: 1.28,
              color: theme.textPrimary,
              textShadow: '0 8px 32px rgba(0,0,0,0.8)',
              opacity: interpolate(frame, [8, 24], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              }),
            }}
          >
            “{quote}”
          </blockquote>

          {/* Live Animated Waveform */}
          <div
            style={{
              marginTop: 42,
              display: 'flex',
              alignItems: 'center',
              justifyContent: isVertical ? 'center' : 'flex-start',
              gap: 6,
              height: 76,
            }}
          >
            {bars.map((amp, i) => (
              <div
                key={i}
                style={{
                  width: isVertical ? 10 : 9,
                  height: `${Math.round(amp * 100)}%`,
                  borderRadius: 99,
                  backgroundColor: i % 5 === 0 ? theme.accentSecondary : theme.accentPrimary,
                  boxShadow: `0 0 12px ${theme.glowPrimary}`,
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

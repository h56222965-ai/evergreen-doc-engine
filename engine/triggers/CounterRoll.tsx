import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { useTheme } from '../core/ThemeProvider';

export interface CounterRollPayload {
  label?: string;
  prefix?: string;
  suffix?: string;
  fromValue?: number;
  toValue?: number;
  crashToValue?: number;
  crashAtProgress?: number;
  decimals?: number;
  deltaLabel?: string;
  caption?: string;
}

const formatNumber = (value: number, decimals: number): string => {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
};

/**
 * Animated rolling numbers ($0 -> $47,000,000,000) with optional violent crash drop
 * and live SVG valuation sparkline graph.
 */
export const CounterRoll: React.FC<{
  payload: CounterRollPayload;
  headline: string;
  subheadline?: string;
  durationInFrames: number;
}> = ({ payload, headline, subheadline, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const theme = useTheme();
  const isVertical = height > width;

  const prefix = payload.prefix ?? '$';
  const suffix = payload.suffix ?? '';
  const fromVal = payload.fromValue ?? 0;
  const toVal = payload.toValue ?? 47_000_000_000;
  const crashTo = payload.crashToValue;
  const crashAt = payload.crashAtProgress ?? 0.62;
  const decimals = payload.decimals ?? 0;

  const totalProgress = interpolate(frame, [0, Math.max(durationInFrames, 1)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const isCrashing = crashTo !== undefined && totalProgress >= crashAt;
  let currentValue: number;
  let shakeX = 0;

  if (crashTo !== undefined && totalProgress >= crashAt) {
    const crashP = interpolate(totalProgress, [crashAt, Math.min(crashAt + 0.22, 1)], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.in(Easing.cubic),
    });
    currentValue = interpolate(crashP, [0, 1], [toVal, crashTo]);
    const shakeAmp = interpolate(crashP, [0, 0.25, 1], [14, 7, 0]);
    shakeX = Math.sin(frame * 2.4) * shakeAmp;
  } else {
    const riseEnd = crashTo !== undefined ? crashAt - 0.08 : 0.72;
    const riseP = interpolate(totalProgress, [0, riseEnd], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.exp),
    });
    currentValue = interpolate(riseP, [0, 1], [fromVal, toVal]);
  }

  const numberColor = isCrashing ? theme.accentDanger : theme.accentSecondary;
  const enter = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 120 },
  });

  // Build SVG sparkline path reflecting growth + optional crash
  const points: string[] = [];
  const sampleCount = 32;
  for (let i = 0; i <= sampleCount; i++) {
    const px = i / sampleCount;
    const drawnX = px * 1000;
    let pyVal: number;
    if (crashTo !== undefined && px >= crashAt) {
      const cp = Math.min((px - crashAt) / 0.22, 1);
      pyVal = 1 - cp * (1 - crashTo / Math.max(toVal, 1));
    } else {
      const rp = Math.min(px / (crashTo !== undefined ? crashAt : 0.85), 1);
      pyVal = Math.pow(rp, 0.7);
    }
    const y = 180 - pyVal * 150;
    if (px <= totalProgress + 0.02) {
      points.push(`${i === 0 ? 'M' : 'L'} ${drawnX.toFixed(1)} ${y.toFixed(1)}`);
    }
  }
  const pathD = points.join(' ');

  // Adaptive font sizing so giant numbers like $47,000,000,000 stay razor crisp
  const formatted = `${prefix}${formatNumber(Math.round(currentValue * Math.pow(10, decimals)) / Math.pow(10, decimals), decimals)}${suffix}`;
  const fontSize =
    formatted.length > 13
      ? isVertical
        ? 78
        : 108
      : formatted.length > 9
        ? isVertical
          ? 96
          : 132
        : isVertical
          ? 122
          : 162;

  return (
    <AbsoluteFill
      style={{
        alignItems: 'center',
        justifyContent: 'center',
        padding: isVertical ? '0 44px' : '0 90px',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: isVertical ? 960 : 1480,
          textAlign: 'center',
          transform: `translateX(${shakeX}px) scale(${0.92 + enter * 0.08})`,
          opacity: enter,
        }}
      >
        <div
          style={{
            fontFamily: theme.fontMono,
            fontSize: isVertical ? 26 : 22,
            letterSpacing: '0.28em',
            textTransform: 'uppercase',
            color: theme.textMuted,
            marginBottom: 18,
          }}
        >
          {payload.label || headline}
        </div>

        {/* Hero Number */}
        <div
          style={{
            fontFamily: theme.fontDisplay,
            fontSize,
            lineHeight: 1,
            fontVariantNumeric: 'tabular-nums',
            color: numberColor,
            textShadow: `0 12px 48px rgba(0,0,0,0.85), 0 0 44px ${isCrashing ? 'rgba(255,46,76,0.5)' : theme.glowSecondary}`,
            letterSpacing: '0.01em',
          }}
        >
          {formatted}
        </div>

        {/* Delta Badge */}
        {(payload.deltaLabel || isCrashing) && (
          <div
            style={{
              display: 'inline-block',
              marginTop: 24,
              padding: '8px 24px',
              borderRadius: 999,
              backgroundColor: isCrashing ? 'rgba(239,68,68,0.18)' : 'rgba(234,179,8,0.16)',
              border: `1.5px solid ${numberColor}`,
              fontFamily: theme.fontMono,
              fontSize: isVertical ? 24 : 20,
              fontWeight: 700,
              letterSpacing: '0.16em',
              color: numberColor,
              textTransform: 'uppercase',
            }}
          >
            {isCrashing ? '▼ VALUATION COLLAPSE' : payload.deltaLabel}
          </div>
        )}

        {/* Animated Sparkline */}
        <div style={{ marginTop: 42, width: '100%', height: 190 }}>
          <svg
            viewBox="0 0 1000 195"
            preserveAspectRatio="none"
            style={{ width: '100%', height: '100%', overflow: 'visible' }}
          >
            <line
              x1="0"
              y1="180"
              x2="1000"
              y2="180"
              stroke="rgba(255,255,255,0.14)"
              strokeWidth="2"
              strokeDasharray="6 8"
            />
            {pathD && (
              <path
                d={pathD}
                fill="none"
                stroke={numberColor}
                strokeWidth="6"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{
                  filter: `drop-shadow(0 0 12px ${numberColor})`,
                }}
              />
            )}
          </svg>
        </div>

        {(payload.caption || subheadline) && (
          <p
            style={{
              margin: '20px auto 0',
              maxWidth: 920,
              fontFamily: theme.fontSans,
              fontSize: isVertical ? 28 : 26,
              color: theme.textMuted,
            }}
          >
            {payload.caption || subheadline}
          </p>
        )}
      </div>
    </AbsoluteFill>
  );
};

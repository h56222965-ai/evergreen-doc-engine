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

export interface BarChartItem {
  label: string;
  value: number;
  displayValue?: string;
  color?: string;
  subtitle?: string;
}

export interface BarChartRacePayload {
  title?: string;
  unit?: string;
  items?: BarChartItem[];
  footnote?: string;
}

const DEFAULT_ITEMS: BarChartItem[] = [
  { label: 'ChatGPT', value: 2, displayValue: '2 Months', subtitle: 'Fastest ever' },
  { label: 'TikTok', value: 9, displayValue: '9 Months' },
  { label: 'Instagram', value: 30, displayValue: '2.5 Years' },
  { label: 'Facebook', value: 54, displayValue: '4.5 Years' },
];

/**
 * Animated comparison bar chart race (e.g., ChatGPT vs Facebook growth to 100M users).
 */
export const BarChartRace: React.FC<{
  payload: BarChartRacePayload;
  headline: string;
  subheadline?: string;
  durationInFrames: number;
}> = ({ payload, headline, subheadline, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const theme = useTheme();
  const isVertical = height > width;

  const items = payload.items && payload.items.length > 0 ? payload.items : DEFAULT_ITEMS;
  const maxVal = Math.max(...items.map((i) => i.value), 1);

  const growProgress = interpolate(frame, [8, Math.max(durationInFrames * 0.72, 24)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const headerEnter = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 120 },
  });

  return (
    <AbsoluteFill
      style={{
        alignItems: 'center',
        justifyContent: 'center',
        padding: isVertical ? '0 54px' : '0 130px',
      }}
    >
      <div style={{ width: '100%', maxWidth: isVertical ? 960 : 1380 }}>
        {/* Header */}
        <div
          style={{
            marginBottom: isVertical ? 48 : 54,
            opacity: headerEnter,
            transform: `translateY(${(1 - headerEnter) * 28}px)`,
          }}
        >
          <div
            style={{
              fontFamily: theme.fontMono,
              fontSize: isVertical ? 22 : 18,
              letterSpacing: '0.24em',
              color: theme.accentPrimary,
              textTransform: 'uppercase',
              marginBottom: 12,
            }}
          >
            {payload.unit || 'COMPARATIVE TIMELINE DATA'}
          </div>
          <h2
            style={{
              margin: 0,
              fontFamily: theme.fontDisplay,
              fontSize: isVertical ? 64 : 74,
              lineHeight: 1.02,
              textTransform: 'uppercase',
              color: theme.textPrimary,
            }}
          >
            {payload.title || headline}
          </h2>
          {subheadline && (
            <p
              style={{
                margin: '12px 0 0',
                fontFamily: theme.fontSans,
                fontSize: isVertical ? 26 : 24,
                color: theme.textMuted,
              }}
            >
              {subheadline}
            </p>
          )}
        </div>

        {/* Animated Bars */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: isVertical ? 32 : 28 }}>
          {items.map((item, idx) => {
            const staggerStart = idx * 6;
            const localP = interpolate(frame, [staggerStart, staggerStart + 36], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.out(Easing.cubic),
            });
            const pct = Math.max(4, (item.value / maxVal) * 100 * growProgress);
            const barColor =
              item.color || (idx === 0 ? theme.accentPrimary : idx === 1 ? theme.accentSecondary : '#475569');
            const isHero = idx === 0;

            return (
              <div
                key={item.label}
                style={{
                  opacity: localP,
                  transform: `translateX(${(1 - localP) * -40}px)`,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    marginBottom: 10,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <span
                      style={{
                        fontFamily: theme.fontDisplay,
                        fontSize: isVertical ? 38 : 34,
                        letterSpacing: '0.04em',
                        textTransform: 'uppercase',
                        color: isHero ? theme.textPrimary : theme.textMuted,
                      }}
                    >
                      {item.label}
                    </span>
                    {item.subtitle && (
                      <span
                        style={{
                          padding: '3px 10px',
                          backgroundColor: barColor,
                          color: '#0a0a0d',
                          fontFamily: theme.fontMono,
                          fontSize: 13,
                          fontWeight: 800,
                          letterSpacing: '0.12em',
                          textTransform: 'uppercase',
                        }}
                      >
                        {item.subtitle}
                      </span>
                    )}
                  </div>

                  <span
                    style={{
                      fontFamily: theme.fontMono,
                      fontSize: isVertical ? 28 : 26,
                      fontWeight: 700,
                      color: isHero ? barColor : theme.textPrimary,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {item.displayValue || `${Math.round(item.value * growProgress)}`}
                  </span>
                </div>

                {/* Track */}
                <div
                  style={{
                    width: '100%',
                    height: isVertical ? 38 : 34,
                    borderRadius: 6,
                    backgroundColor: 'rgba(255,255,255,0.06)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    overflow: 'hidden',
                    position: 'relative',
                  }}
                >
                  <div
                    style={{
                      width: `${pct}%`,
                      height: '100%',
                      borderRadius: 5,
                      background: `linear-gradient(90deg, ${barColor}cc 0%, ${barColor} 100%)`,
                      boxShadow: isHero ? `0 0 28px ${barColor}88` : undefined,
                      position: 'relative',
                    }}
                  >
                    {/* Subtle moving shimmer */}
                    <div
                      style={{
                        position: 'absolute',
                        inset: 0,
                        background:
                          'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.22) 50%, transparent 100%)',
                        transform: `translateX(${((frame * 2.6 + idx * 40) % 240) - 120}%)`,
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {payload.footnote && (
          <div
            style={{
              marginTop: 34,
              fontFamily: theme.fontMono,
              fontSize: 16,
              letterSpacing: '0.14em',
              color: theme.textMuted,
              textTransform: 'uppercase',
            }}
          >
            {payload.footnote}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};

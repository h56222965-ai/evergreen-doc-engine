import React, { useId } from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { useTheme } from '../core/ThemeProvider';

export interface InkSplashRevealPayload {
  kicker?: string;
  headline?: string;
  subheadline?: string;
  imageUrl?: string;
  inkColor?: string;
}

export const InkSplashReveal: React.FC<{ payload: InkSplashRevealPayload; headline: string; subheadline?: string }> = ({
  payload,
  headline,
  subheadline,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const theme = useTheme();
  const reactId = useId();
  const isVertical = height > width;

  const splashProgress = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 90, mass: 0.9 },
  });

  const radius = interpolate(splashProgress, [0, 1], [0, 145]);
  const textEnter = interpolate(frame, [10, 28], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const textDrift = Math.sin(frame / fps * 0.9) * 5;
  const inkColor = payload.inkColor ?? theme.accentPrimary;
  const displayHeadline = payload.headline || headline;
  const displaySub = payload.subheadline || subheadline;
  const maskId = `ink-mask-${reactId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  // Surrounding organic splatter droplets (frame-locked pure vector blobs for blazing CPU render speed)
  const droplets = [
    { cx: 28, cy: 36, r: 9, delay: 4 },
    { cx: 74, cy: 30, r: 12, delay: 6 },
    { cx: 80, cy: 68, r: 8, delay: 9 },
    { cx: 22, cy: 70, r: 10, delay: 7 },
    { cx: 52, cy: 19, r: 6, delay: 11 },
    { cx: 48, cy: 82, r: 7, delay: 12 },
    { cx: 36, cy: 26, r: 5.5, delay: 5 },
    { cx: 66, cy: 74, r: 6.5, delay: 8 },
    { cx: 18, cy: 52, r: 5, delay: 10 },
    { cx: 83, cy: 48, r: 5.5, delay: 10 },
  ];

  // Organic multi-lobe silhouette cluster around center
  const lobes = [
    { cx: 44, cy: 45, rx: 0.34, ry: 0.28, rot: -14 },
    { cx: 57, cy: 47, rx: 0.31, ry: 0.33, rot: 22 },
    { cx: 50, cy: 57, rx: 0.35, ry: 0.25, rot: 8 },
    { cx: 46, cy: 53, rx: 0.27, ry: 0.32, rot: -28 },
  ];

  return (
    <AbsoluteFill
      style={{
        alignItems: 'center',
        justifyContent: 'center',
        padding: isVertical ? '0 64px' : '0 120px',
      }}
    >
      {/* Expanding organic ink splatter wash (pure vector — zero CPU displacement filter) */}
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="xMidYMid slice"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          opacity: 0.88,
        }}
      >
        <defs>
          <mask id={maskId}>
            <rect width="100" height="100" fill="black" />
            <g>
              <circle cx="50" cy="50" r={radius * 0.38} fill="white" />
              {lobes.map((l, i) => (
                <ellipse
                  key={`lobe-${i}`}
                  cx={l.cx}
                  cy={l.cy}
                  rx={radius * l.rx}
                  ry={radius * l.ry}
                  transform={`rotate(${l.rot} ${l.cx} ${l.cy})`}
                  fill="white"
                />
              ))}
              {droplets.map((d, i) => {
                const dp = interpolate(frame, [d.delay, d.delay + 16], [0, 1], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                  easing: Easing.out(Easing.back(1.5)),
                });
                return (
                  <circle
                    key={i}
                    cx={d.cx}
                    cy={d.cy}
                    r={d.r * dp * 1.15}
                    fill="white"
                  />
                );
              })}
            </g>
          </mask>
        </defs>

        {/* Ink halo ring */}
        <g opacity={0.34}>
          <circle cx="50" cy="50" r={radius * 0.44} fill={inkColor} />
          {lobes.map((l, i) => (
            <ellipse
              key={`halo-${i}`}
              cx={l.cx}
              cy={l.cy}
              rx={radius * (l.rx + 0.04)}
              ry={radius * (l.ry + 0.04)}
              transform={`rotate(${l.rot} ${l.cx} ${l.cy})`}
              fill={inkColor}
            />
          ))}
        </g>

        {/* Masked archival photo or textured panel */}
        <g mask={`url(#${maskId})`}>
          <rect width="100" height="100" fill={theme.bgElevated} />
          {payload.imageUrl && (
            <foreignObject width="100" height="100">
              <div style={{ width: '100%', height: '100%', opacity: 0.52 }}>
                <Img
                  src={payload.imageUrl}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    filter: 'grayscale(100%) contrast(1.25)',
                  }}
                />
              </div>
            </foreignObject>
          )}
        </g>
      </svg>

      {/* Bold Editorial Typography */}
      <div
        style={{
          position: 'relative',
          zIndex: 4,
          textAlign: 'center',
          maxWidth: isVertical ? 900 : 1260,
          transform: `translateY(${(1 - textEnter) * 42 + textDrift}px) scale(${0.94 + textEnter * 0.06})`,
          opacity: textEnter,
        }}
      >
        {(payload.kicker ?? '').length > 0 && (
          <div
            style={{
              display: 'inline-block',
              padding: '8px 22px',
              marginBottom: 24,
              backgroundColor: inkColor,
              color: '#0a0a0d',
              fontFamily: theme.fontMono,
              fontSize: isVertical ? 22 : 18,
              fontWeight: 800,
              letterSpacing: '0.24em',
              textTransform: 'uppercase',
              transform: 'rotate(-1.2deg)',
              boxShadow: `0 12px 32px ${theme.glowPrimary}`,
            }}
          >
            {payload.kicker}
          </div>
        )}

        <h1
          style={{
            margin: 0,
            fontFamily: theme.fontDisplay,
            fontSize: isVertical ? 88 : 112,
            lineHeight: 0.96,
            letterSpacing: '0.02em',
            textTransform: 'uppercase',
            color: theme.textPrimary,
            textShadow: `0 10px 40px rgba(0,0,0,0.85), 0 0 28px ${theme.glowPrimary}`,
          }}
        >
          {displayHeadline}
        </h1>

        {displaySub && (
          <p
            style={{
              margin: '28px auto 0',
              maxWidth: isVertical ? 780 : 940,
              fontFamily: theme.fontSerif,
              fontStyle: 'italic',
              fontSize: isVertical ? 34 : 32,
              lineHeight: 1.38,
              color: theme.paper,
              opacity: interpolate(frame, [20, 38], [0, 0.94], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              }),
            }}
          >
            {displaySub}
          </p>
        )}
      </div>
    </AbsoluteFill>
  );
};

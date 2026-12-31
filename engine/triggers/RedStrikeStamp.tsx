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

export interface RedStrikeStampPayload {
  subjectTitle?: string;
  subjectSubtitle?: string;
  stampText?: string;
  showRedX?: boolean;
  stampDelayFrames?: number;
}

/**
 * Animated red brush X + slamming distressed stamp (FIRED, RESIGNED, BANKRUPT, EXPOSED)
 * with realistic impact recoil shake.
 */
export const RedStrikeStamp: React.FC<{
  payload: RedStrikeStampPayload;
  headline: string;
  subheadline?: string;
}> = ({ payload, headline, subheadline }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const theme = useTheme();
  const isVertical = height > width;

  const stampDelay = payload.stampDelayFrames ?? 22;
  const showX = payload.showRedX ?? true;
  const stampText = payload.stampText || 'BANKRUPT';
  const subjectTitle = payload.subjectTitle || headline;
  const subjectSubtitle = payload.subjectSubtitle || subheadline;

  // Background card enters first
  const cardEnter = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 120 },
  });

  // Stamp slams down sharply after delay
  const stampFrame = Math.max(0, frame - stampDelay);
  const stampSpring = spring({
    frame: stampFrame,
    fps,
    config: { damping: 11, stiffness: 260, mass: 0.7 },
  });
  const stampScale = frame < stampDelay ? 2.8 : interpolate(stampSpring, [0, 1], [2.8, 1]);
  const stampOpacity = frame < stampDelay ? 0 : interpolate(stampFrame, [0, 4], [0, 0.96], { extrapolateRight: 'clamp' });

  // Impact recoil shake right after stamp hits
  const shakeDecay =
    frame >= stampDelay && frame < stampDelay + 14
      ? interpolate(frame, [stampDelay, stampDelay + 14], [1, 0])
      : 0;
  const shakeX = Math.sin(frame * 3.1) * 14 * shakeDecay;
  const shakeY = Math.cos(frame * 2.7) * 9 * shakeDecay;

  // Red brush stroke X animation
  const stroke1 = interpolate(frame, [stampDelay - 12, stampDelay - 2], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const stroke2 = interpolate(frame, [stampDelay - 6, stampDelay + 4], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  return (
    <AbsoluteFill
      style={{
        alignItems: 'center',
        justifyContent: 'center',
        padding: isVertical ? '0 44px' : '0 100px',
        transform: `translate(${shakeX}px, ${shakeY}px)`,
      }}
    >
      {/* Dossier Target Card */}
      <div
        style={{
          position: 'relative',
          width: isVertical ? 880 : 1080,
          padding: isVertical ? '88px 54px' : '84px 78px',
          backgroundColor: theme.paper,
          color: theme.paperInk,
          borderRadius: 6,
          boxShadow: '0 38px 90px rgba(0,0,0,0.82)',
          transform: `scale(${0.9 + cardEnter * 0.1}) rotate(-1deg)`,
          opacity: cardEnter,
          textAlign: 'center',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            fontFamily: theme.fontMono,
            fontSize: 18,
            letterSpacing: '0.26em',
            color: '#57534e',
            textTransform: 'uppercase',
            marginBottom: 18,
          }}
        >
          OFFICIAL STATUS // TERMINATED
        </div>

        <h2
          style={{
            margin: 0,
            fontFamily: theme.fontDisplay,
            fontSize: isVertical ? 74 : 88,
            lineHeight: 1.0,
            textTransform: 'uppercase',
            color: '#171512',
            opacity: frame >= stampDelay ? 0.42 : 1,
          }}
        >
          {subjectTitle}
        </h2>

        {subjectSubtitle && (
          <p
            style={{
              margin: '20px auto 0',
              maxWidth: 760,
              fontFamily: theme.fontSerif,
              fontSize: isVertical ? 30 : 28,
              color: '#44403c',
              opacity: frame >= stampDelay ? 0.45 : 0.9,
            }}
          >
            {subjectSubtitle}
          </p>
        )}

        {/* Animated Red Brush X */}
        {showX && (
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              pointerEvents: 'none',
              opacity: 0.72,
            }}
          >
            <line
              x1="12"
              y1="14"
              x2={12 + 76 * stroke1}
              y2={14 + 72 * stroke1}
              stroke="#dc2626"
              strokeWidth="4.8"
              strokeLinecap="round"
            />
            <line
              x1="88"
              y1="14"
              x2={88 - 76 * stroke2}
              y2={14 + 72 * stroke2}
              stroke="#dc2626"
              strokeWidth="4.8"
              strokeLinecap="round"
            />
          </svg>
        )}

        {/* Slamming Distressed Stamp */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              padding: isVertical ? '20px 44px' : '22px 58px',
              border: '10px solid #dc2626',
              borderRadius: 12,
              backgroundColor: 'rgba(243, 237, 224, 0.88)',
              color: '#dc2626',
              fontFamily: theme.fontDisplay,
              fontSize: isVertical ? 88 : 112,
              fontWeight: 900,
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              transform: `rotate(-11deg) scale(${stampScale})`,
              opacity: stampOpacity,
              boxShadow: '0 0 0 4px rgba(220,38,38,0.28), 0 18px 40px rgba(0,0,0,0.45)',
            }}
          >
            {stampText}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
